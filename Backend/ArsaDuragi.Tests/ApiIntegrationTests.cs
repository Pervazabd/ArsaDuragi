using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Collections.Concurrent;
using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.API.Common;
using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Auth;
using ArsaDuragi.Application.DTOs.Contact;
using ArsaDuragi.Application.DTOs.Location;
using ArsaDuragi.Application.DTOs.PropertyAd;
using ArsaDuragi.Application.DTOs.PropertyImage;
using ArsaDuragi.Domain.Enums;
using ArsaDuragi.Persistence.Context;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace ArsaDuragi.Tests;

/// <summary>Boots the real API in memory (real controllers, JWT, middleware, validation) on an in-memory database.</summary>
 public class ApiFactory : WebApplicationFactory<Program>
{
    public const string AdminEmail = "admin@arsaduragi.test";
    public const string AdminPassword = "Admin#Test123";

    private readonly string _dbName = "api-tests-" + Guid.NewGuid();

    static ApiFactory()
    {
        // Environment variables are read very early by the host, so Program.cs sees them. No secrets are stored in the repo.
        Environment.SetEnvironmentVariable("Jwt__Secret", "integration-test-secret-key-0123456789-abcdef");
        Environment.SetEnvironmentVariable("ConnectionStrings__DefaultConnection", "Host=unused;Database=unused");
        Environment.SetEnvironmentVariable("Seed__AdminEmail", AdminEmail);
        Environment.SetEnvironmentVariable("Seed__AdminPassword", AdminPassword);
        Environment.SetEnvironmentVariable("Seed__DemoListings", "false");
        Environment.SetEnvironmentVariable("RateLimiting__AuthPermitLimit", "100000");
        Environment.SetEnvironmentVariable("RateLimiting__ContactPermitLimit", "100000");
        Environment.SetEnvironmentVariable("RateLimiting__GeneralPermitLimit", "100000");
        Environment.SetEnvironmentVariable("RateLimiting__EmailPerIpLimit", "100000");
        Environment.SetEnvironmentVariable("RateLimiting__EmailHourlyLimit", "100000");
    }

    public async Task<string> RequestVerificationAsync(string email)
    {
        using var client = CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/register/request-verification",
            new EmailRequestDto { Email = email });

        Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);

        return Services.GetRequiredService<TestEmailService>().TakeToken(email);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureTestServices(services =>
        {
            // EF Core 9+ keeps the UseNpgsql(...) call as an IDbContextOptionsConfiguration as well: remove both,
            // otherwise PostgreSQL and the in-memory provider end up registered together.
            var npgsql = services.Where(d =>
                    d.ServiceType == typeof(DbContextOptions<AppDbContext>) ||
                    d.ServiceType == typeof(IDbContextOptionsConfiguration<AppDbContext>))
                .ToList();
            foreach (var descriptor in npgsql) services.Remove(descriptor);
            services.AddDbContext<AppDbContext>(o => o.UseInMemoryDatabase(_dbName));

            services.AddSingleton<TestEmailService>();
            services.AddSingleton<IEmailService>(
                sp => sp.GetRequiredService<TestEmailService>());

            // The general flow tests below let customers post (moderation flow). The real default is admin-only,
            // which is covered by AdminOnlyApiFactory / AdminOnlyIntegrationTests.
            services.Configure<ModerationOptions>(o => o.AdminOnlyPosting = false);
        });
    }
}

internal sealed class TestEmailService : IEmailService
{
    private readonly ConcurrentDictionary<string, string> _messages = new();

    public Task SendAsync(
        string to, string subject, string htmlBody, CancellationToken ct = default)
    {
        _messages[to] = htmlBody;
        return Task.CompletedTask;
    }

    public string TakeToken(string email)
    {
        Assert.True(_messages.TryRemove(email, out var body),
            $"No test email was sent to {email}.");

        // The code is the 6-digit number standing alone in the mail (the old-address notice has none).
        var match = System.Text.RegularExpressions.Regex.Match(body!, @">(\d{6})<");
        return match.Success ? match.Groups[1].Value : WebUtility.HtmlDecode(body!);
    }
}

public class ApiIntegrationTests : IClassFixture<ApiFactory>
{
    private static readonly byte[] Jpeg = TestImages.Jpeg();
    private readonly ApiFactory _factory;

    public ApiIntegrationTests(ApiFactory factory) => _factory = factory;

    // ------------------------------------------------------------------ helpers

    private HttpClient Anonymous() => _factory.CreateClient();

    private HttpClient WithToken(string token)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private static async Task<T> Data<T>(HttpResponseMessage response)
    {
        var body = await response.Content.ReadFromJsonAsync<ApiResponse<T>>();
        Assert.NotNull(body);
        return body!.Data!;
    }

    private async Task<AuthResponseDto> RegisterAsync(
    string? email = null, string? token = null)
    {
        email ??= $"user{Guid.NewGuid():N}@gmail.com";
        token ??= await _factory.RequestVerificationAsync(email);

        using var client = Anonymous();
        var response = await client.PostAsJsonAsync("/api/auth/register", new RegisterDto
        {
            FullName = "Integration User",
            Email = email,
            PhoneNumber = "+994501234567",
            Password = "Passw0rd1",
            ConfirmPassword = "Passw0rd1",
            VerificationToken = token
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await Data<AuthResponseDto>(response);
    }

    private async Task<AuthResponseDto> LoginAdminAsync()
    {
        var response = await Anonymous().PostAsJsonAsync("/api/auth/login", new LoginDto { Email = ApiFactory.AdminEmail, Password = ApiFactory.AdminPassword });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await Data<AuthResponseDto>(response);
    }

    private async Task<(int cityId, int districtId)> FirstLocationAsync()
    {
        var cities = await Data<List<CityDto>>(await Anonymous().GetAsync("/api/cities"));
        var city = cities.First();
        var districts = await Data<List<DistrictDto>>(await Anonymous().GetAsync($"/api/districts?cityId={city.Id}"));
        return (city.Id, districts.First().Id);
    }

    private static PropertyAdCreateDto NewProperty(int cityId, int districtId, string title = "Integration test arsa") => new()
    {
        Title = title,
        Description = "An integration test listing with a long enough description.",
        Address = "Merdakan, Bakü",
        Price = 123_000,
        Area = 750,
        PropertyType = PropertyType.Land,
        Zoning = PropertyZoning.Residential,
        Terrain = TerrainType.Flat,
        RoadAccess = RoadAccessType.AsphaltFrontage,
        Utilities = new List<UtilityType> { UtilityType.Electricity, UtilityType.Water },
        CityId = cityId,
        DistrictId = districtId
    };

    private async Task<PropertyAdGetDto> CreatePropertyAsync(string token, string title)
    {
        var (cityId, districtId) = await FirstLocationAsync();
        var response = await WithToken(token).PostAsJsonAsync("/api/properties", NewProperty(cityId, districtId, title));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await Data<PropertyAdGetDto>(response);
    }

    // ------------------------------------------------------------------ tests

    [Fact]
    public async Task Register_login_and_invalid_login()
    {
        var email = $"login{Guid.NewGuid():N}@gmail.com";
        var token = await _factory.RequestVerificationAsync(email);
        await RegisterAsync(email, token);

        var ok = await Anonymous().PostAsJsonAsync("/api/auth/login", new LoginDto { Email = email, Password = "Passw0rd1" });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        var auth = await Data<AuthResponseDto>(ok);
        Assert.Contains("User", auth.Roles);
        Assert.False(string.IsNullOrEmpty(auth.AccessToken));
        Assert.False(string.IsNullOrEmpty(auth.RefreshToken));

        var bad = await Anonymous().PostAsJsonAsync("/api/auth/login", new LoginDto { Email = email, Password = "WrongPassw0rd" });
        Assert.Equal(HttpStatusCode.Unauthorized, bad.StatusCode);

        var duplicate = await Anonymous().PostAsJsonAsync("/api/auth/register", new RegisterDto
        {
            FullName = "Dup",
            Email = email,
            Password = "Passw0rd1",
            ConfirmPassword = "Passw0rd1",
            VerificationToken = token,
        });
        // The code was consumed by the successful registration, so it is rejected before the duplicate check.
        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
    }

    [Fact]
    public async Task Registration_rejects_non_gmail_and_tokens_issued_for_other_addresses()
    {
        var email = $"user{Guid.NewGuid():N}@gmail.com";
        var token = await _factory.RequestVerificationAsync(email);
        using var client = Anonymous();

        var dto = new RegisterDto
        {
            FullName = "Test User",
            Email = email,
            Password = "Passw0rd1",
            ConfirmPassword = "Passw0rd1"
        };

        // Token olmadan qeydiyyat.
        var noToken = await client.PostAsJsonAsync("/api/auth/register", dto);
        Assert.Equal(HttpStatusCode.BadRequest, noToken.StatusCode);

        // Gmail xaricindəki ünvanla token sorğusu və qeydiyyat.
        dto.Email = "example@outlook.com";
        dto.VerificationToken = token;

        var nonGmailRequest = await client.PostAsJsonAsync(
            "/api/auth/register/request-verification",
            new EmailRequestDto { Email = dto.Email });
        Assert.Equal(HttpStatusCode.BadRequest, nonGmailRequest.StatusCode);

        var nonGmailRegister = await client.PostAsJsonAsync("/api/auth/register", dto);
        Assert.Equal(HttpStatusCode.BadRequest, nonGmailRegister.StatusCode);

        // Bir Gmail ünvanının tokeni ilə başqa Gmail ünvanını qeydiyyatdan keçirmək.
        dto.Email = $"other{Guid.NewGuid():N}@gmail.com";

        var wrongAddress = await client.PostAsJsonAsync("/api/auth/register", dto);
        Assert.Equal(HttpStatusCode.BadRequest, wrongAddress.StatusCode);
    }

    [Fact]
    public async Task Registration_code_can_be_checked_first_and_still_used_to_register()
    {
        var email = $"steps{Guid.NewGuid():N}@gmail.com";
        var code = await _factory.RequestVerificationAsync(email);
        using var client = Anonymous();

        var wrong = await client.PostAsJsonAsync("/api/auth/register/verify-code",
            new VerifyCodeDto { Email = email, Code = code == "000000" ? "000001" : "000000" });
        Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);

        var right = await client.PostAsJsonAsync("/api/auth/register/verify-code", new VerifyCodeDto { Email = email, Code = code });
        Assert.Equal(HttpStatusCode.NoContent, right.StatusCode);

        // the checked code is still valid for the actual registration
        await RegisterAsync(email, code);
    }

    [Fact]
    public async Task Password_reset_code_can_be_checked_before_the_new_password()
    {
        var auth = await RegisterAsync();
        using var client = Anonymous();
        await client.PostAsJsonAsync("/api/auth/forgot-password", new EmailRequestDto { Email = auth.Email });
        var code = _factory.Services.GetRequiredService<TestEmailService>().TakeToken(auth.Email);

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/auth/reset-password/verify-code",
            new VerifyCodeDto { Email = "nobody@gmail.com", Code = code })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/reset-password/verify-code",
            new VerifyCodeDto { Email = auth.Email, Code = code })).StatusCode);

        var reset = await client.PostAsJsonAsync("/api/auth/reset-password", new ResetPasswordDto
        {
            Email = auth.Email, Token = code, NewPassword = "NewPassw0rd", ConfirmPassword = "NewPassw0rd"
        });
        Assert.Equal(HttpStatusCode.NoContent, reset.StatusCode);
    }

    [Fact]
    public async Task Registration_code_stops_working_after_five_wrong_attempts()
    {
        var email = $"user{Guid.NewGuid():N}@gmail.com";
        var code = await _factory.RequestVerificationAsync(email);
        Assert.Matches(@"\A[0-9]{6}\z", code);

        using var client = Anonymous();
        var dto = new RegisterDto
        {
            FullName = "Integration User",
            Email = email,
            Password = "Passw0rd1",
            ConfirmPassword = "Passw0rd1",
            VerificationToken = code == "000000" ? "000001" : "000000"
        };

        for (var i = 0; i < 5; i++)
        {
            var wrong = await client.PostAsJsonAsync("/api/auth/register", dto);
            Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);
        }

        dto.VerificationToken = code;
        var exhausted = await client.PostAsJsonAsync("/api/auth/register", dto);
        Assert.Equal(HttpStatusCode.BadRequest, exhausted.StatusCode);
    }

    [Fact]
    public async Task Password_reset_changes_password_revokes_refresh_token_and_rejects_reuse()
    {
        var auth = await RegisterAsync();
        using var client = Anonymous();

        var unknownAccount = await client.PostAsJsonAsync(
            "/api/auth/forgot-password",
            new EmailRequestDto { Email = "unknown@example.com" });
        Assert.Equal(HttpStatusCode.Accepted, unknownAccount.StatusCode);

        var knownAccount = await client.PostAsJsonAsync(
            "/api/auth/forgot-password",
            new EmailRequestDto { Email = auth.Email });
        Assert.Equal(HttpStatusCode.Accepted, knownAccount.StatusCode);

        var token = _factory.Services
            .GetRequiredService<TestEmailService>()
            .TakeToken(auth.Email);

        Assert.Matches(@"\A[0-9]{6}\z", token);

        var reset = new ResetPasswordDto
        {
            Email = auth.Email,
            Token = token == "000000" ? "000001" : "000000",
            NewPassword = "NewPassw0rd",
            ConfirmPassword = "NewPassw0rd"
        };

        var invalidReset = await client.PostAsJsonAsync("/api/auth/reset-password", reset);
        Assert.Equal(HttpStatusCode.BadRequest, invalidReset.StatusCode);

        reset.Token = token;
        var validReset = await client.PostAsJsonAsync("/api/auth/reset-password", reset);
        Assert.Equal(HttpStatusCode.NoContent, validReset.StatusCode);

        var reusedToken = await client.PostAsJsonAsync("/api/auth/reset-password", reset);
        Assert.Equal(HttpStatusCode.BadRequest, reusedToken.StatusCode);

        var oldRefresh = await client.PostAsJsonAsync(
            "/api/auth/refresh",
            new RefreshTokenRequestDto { RefreshToken = auth.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, oldRefresh.StatusCode);

        var oldPassword = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginDto { Email = auth.Email, Password = "Passw0rd1" });
        Assert.Equal(HttpStatusCode.Unauthorized, oldPassword.StatusCode);

        var newPassword = await client.PostAsJsonAsync(
            "/api/auth/login",
            new LoginDto { Email = auth.Email, Password = reset.NewPassword });
        Assert.Equal(HttpStatusCode.OK, newPassword.StatusCode);
    }

    [Fact]
    public async Task Password_reset_code_is_rejected_after_five_wrong_attempts()
    {
        var auth = await RegisterAsync();
        using var client = Anonymous();

        var response = await client.PostAsJsonAsync(
            "/api/auth/forgot-password",
            new EmailRequestDto { Email = auth.Email });

        Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);

        var code = _factory.Services
            .GetRequiredService<TestEmailService>()
            .TakeToken(auth.Email);

        var reset = new ResetPasswordDto
        {
            Email = auth.Email,
            Token = code == "000000" ? "000001" : "000000",
            NewPassword = "NewPassw0rd",
            ConfirmPassword = "NewPassw0rd"
        };

        for (var attempt = 0; attempt < 5; attempt++)
        {
            var wrong = await client.PostAsJsonAsync(
                "/api/auth/reset-password", reset);

            Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);
        }

        reset.Token = code;

        var exhausted = await client.PostAsJsonAsync(
            "/api/auth/reset-password", reset);

        Assert.Equal(HttpStatusCode.BadRequest, exhausted.StatusCode);
    }


    [Fact]
    public async Task Invalid_registration_returns_400_with_the_standard_error_envelope()
    {
        var response = await Anonymous().PostAsJsonAsync("/api/auth/register", new RegisterDto
        {
            FullName = "X",
            Email = "nope",
            Password = "weak",
            ConfirmPassword = "different"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<ApiResponse<object>>();
        Assert.False(body!.Success);
        Assert.NotEmpty(body.Errors);
    }

    [Fact]
    public async Task Anonymous_gets_401_and_normal_user_gets_403_on_admin_endpoints()
    {
        var anonymous = await Anonymous().PostAsJsonAsync("/api/properties", NewProperty(1, 1));
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);

        var user = await RegisterAsync();
        var forbidden = await WithToken(user.AccessToken).GetAsync("/api/admin/properties");
        Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);

        var noAdminForCities = await WithToken(user.AccessToken).PostAsJsonAsync("/api/cities", new CityUpsertDto { Name = "Hacker City" });
        Assert.Equal(HttpStatusCode.Forbidden, noAdminForCities.StatusCode);
    }

    [Fact]
    public async Task Admin_listing_is_published_immediately_and_visible_to_public()
    {
        var user = await RegisterAsync();
        var admin = await LoginAdminAsync();

        var created = await CreatePropertyAsync(admin.AccessToken, "Moderation flow arsa");

        // Admin-created listings are published immediately.
        Assert.Equal("Active", created.Status);

        // The listing is immediately visible to anonymous visitors.
        var publicList = await Data<PagedResult<PropertyAdListDto>>(
            await Anonymous().GetAsync("/api/properties?search=Moderation%20flow"));

        Assert.Equal(1, publicList.TotalCount);
        Assert.Contains(publicList.Items, p => p.Id == created.Id);

        Assert.Equal(
            HttpStatusCode.OK,
            (await Anonymous().GetAsync($"/api/properties/{created.Slug}")).StatusCode);

        // Admin sees the listing in their own active listings.
        var mine = await Data<PagedResult<PropertyAdListDto>>(
            await WithToken(admin.AccessToken).GetAsync("/api/users/me/properties?status=Active"));

        Assert.Contains(mine.Items, p => p.Id == created.Id);

        // A normal user cannot access the approval endpoint.
        Assert.Equal(
            HttpStatusCode.Forbidden,
            (await WithToken(user.AccessToken)
                .PostAsync($"/api/admin/properties/{created.Id}/approve", null)).StatusCode);
    }

    [Fact]
    public async Task Another_user_cannot_edit_or_delete_my_listing()
    {
        var owner = await RegisterAsync();
        var stranger = await RegisterAsync();
        var admin = await LoginAdminAsync();
        var created = await CreatePropertyAsync(admin.AccessToken, "Ownership arsa");
        var (cityId, districtId) = await FirstLocationAsync();

        var update = new PropertyAdUpdateDto
        {
            Title = "Stolen title",
            Description = "A long enough description for the update.",
            Address = "Somewhere",
            Price = 1,
            Area = 1,
            PropertyType = PropertyType.Land,
            Zoning = PropertyZoning.Residential,
            Terrain = TerrainType.Flat,
            RoadAccess = RoadAccessType.RoadFrontage,
            Utilities = new List<UtilityType>(),
            CityId = cityId,
            DistrictId = districtId
        };

        Assert.Equal(HttpStatusCode.Forbidden, (await WithToken(stranger.AccessToken).PutAsJsonAsync($"/api/properties/{created.Id}", update)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await WithToken(stranger.AccessToken).DeleteAsync($"/api/properties/{created.Id}")).StatusCode);

        Assert.Equal(HttpStatusCode.Forbidden, (await WithToken(owner.AccessToken).PutAsJsonAsync($"/api/properties/{created.Id}", update)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await WithToken(owner.AccessToken).DeleteAsync($"/api/properties/{created.Id}")).StatusCode);

        var adminClient = WithToken(admin.AccessToken);
        Assert.Equal(HttpStatusCode.OK, (await adminClient.PutAsJsonAsync($"/api/properties/{created.Id}", update)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await adminClient.DeleteAsync($"/api/properties/{created.Id}")).StatusCode);
    }

    [Fact]
    public async Task Favorites_flow_add_duplicate_list_remove()
    {
        var owner = await RegisterAsync();
        var admin = await LoginAdminAsync();
        var fan = await RegisterAsync();
        var created = await CreatePropertyAsync(admin.AccessToken, "Favorite flow arsa");
        await WithToken(admin.AccessToken).PostAsync($"/api/admin/properties/{created.Id}/approve", null);
        var client = WithToken(fan.AccessToken);

        Assert.Equal(HttpStatusCode.Created, (await client.PostAsync($"/api/favorites/{created.Id}", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await client.PostAsync($"/api/favorites/{created.Id}", null)).StatusCode);

        var list = await Data<PagedResult<ArsaDuragi.Application.DTOs.Favorite.FavoriteDto>>(await client.GetAsync("/api/favorites"));
        Assert.Single(list.Items);
        Assert.Equal(created.Id, list.Items[0].Property.Id);

        Assert.Equal(HttpStatusCode.Unauthorized, (await Anonymous().GetAsync("/api/favorites")).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/favorites/{created.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync($"/api/favorites/{created.Id}")).StatusCode);
    }

    [Fact]
    public async Task Refresh_token_is_rotated_and_reuse_is_detected()
    {
        var first = await RegisterAsync();

        var refreshed = await Anonymous().PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto { RefreshToken = first.RefreshToken });
        Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
        var second = await Data<AuthResponseDto>(refreshed);
        Assert.NotEqual(first.RefreshToken, second.RefreshToken);

        // the new access token works
        Assert.Equal(HttpStatusCode.OK, (await WithToken(second.AccessToken).GetAsync("/api/users/me")).StatusCode);

        // using the OLD refresh token again = theft signal: refused, and every token of the user is revoked
        var reuse = await Anonymous().PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto { RefreshToken = first.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, reuse.StatusCode);

        var newestNowDead = await Anonymous().PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto { RefreshToken = second.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, newestNowDead.StatusCode);
    }

    [Fact]
    public async Task Logout_revokes_the_refresh_token()
    {
        var auth = await RegisterAsync();

        var logout = await Anonymous().PostAsJsonAsync("/api/auth/logout", new RefreshTokenRequestDto { RefreshToken = auth.RefreshToken });
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        var refresh = await Anonymous().PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto { RefreshToken = auth.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);
    }

    [Fact]
    public async Task Cookie_mode_keeps_the_refresh_token_out_of_javascript()
    {
        var registered = await RegisterAsync();

        // The client stores cookies like a browser does.
        using var browser = _factory.CreateClient();
        browser.DefaultRequestHeaders.Add("X-Auth-Cookie", "1");

        var login = await browser.PostAsJsonAsync("/api/auth/login", new LoginDto { Email = registered.Email, Password = "Passw0rd1" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        Assert.Equal(string.Empty, (await Data<AuthResponseDto>(login)).RefreshToken);

        var setCookie = Assert.Single(login.Headers.GetValues("Set-Cookie"));
        Assert.Contains("arsaDuragi.refresh=", setCookie);
        Assert.Contains("httponly", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=strict", setCookie, StringComparison.OrdinalIgnoreCase);

        // refresh with an empty body: the cookie is used
        var refresh = await browser.PostAsJsonAsync("/api/auth/refresh", new { });
        Assert.Equal(HttpStatusCode.OK, refresh.StatusCode);
        var refreshed = await Data<AuthResponseDto>(refresh);
        Assert.False(string.IsNullOrEmpty(refreshed.AccessToken));
        Assert.Equal(string.Empty, refreshed.RefreshToken);

        var logout = await browser.PostAsJsonAsync("/api/auth/logout", new { });
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        var afterLogout = await browser.PostAsJsonAsync("/api/auth/refresh", new { });
        Assert.Equal(HttpStatusCode.Unauthorized, afterLogout.StatusCode);
    }

    [Fact]
    public async Task Image_upload_accepts_real_images_rejects_fakes_and_cleans_up()
    {
        var admin = await LoginAdminAsync();
        var created = await CreatePropertyAsync(admin.AccessToken, "Image upload arsa");
        var client = WithToken(admin.AccessToken);

        // a text file pretending to be a JPEG
        var fake = new MultipartFormDataContent();
        fake.Add(new ByteArrayContent("<script>alert(1)</script>"u8.ToArray()), "files", "evil.jpg");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsync($"/api/properties/{created.Id}/images", fake)).StatusCode);

        // a real (small) JPEG
        var good = new MultipartFormDataContent();
        var file = new ByteArrayContent(Jpeg);
        file.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        good.Add(file, "files", "photo.jpg");
        var upload = await client.PostAsync($"/api/properties/{created.Id}/images", good);
        Assert.Equal(HttpStatusCode.Created, upload.StatusCode);

        var images = await Data<List<PropertyImageDto>>(upload);
        Assert.Single(images);
        Assert.True(images[0].IsMain);
        Assert.StartsWith($"/uploads/properties/{created.Id}/", images[0].Url); // relative: works on any domain

        // the stored file is served as a static file with the anti-sniffing header
        var served = await Anonymous().GetAsync(images[0].Url);
        Assert.Equal(HttpStatusCode.OK, served.StatusCode);
        Assert.Equal("image/webp", served.Content.Headers.ContentType?.MediaType); // uploads are re-encoded as WebP
        Assert.EndsWith("-thumb.webp", images[0].ThumbnailUrl);
        Assert.Equal(HttpStatusCode.OK, (await Anonymous().GetAsync(images[0].ThumbnailUrl)).StatusCode);
        Assert.Contains("nosniff", served.Headers.GetValues("X-Content-Type-Options"));
        Assert.Contains("immutable", served.Headers.CacheControl?.ToString());

        // an unknown upload path is a plain 404 (never the website or an API response)
        Assert.Equal(HttpStatusCode.NotFound, (await Anonymous().GetAsync("/uploads/properties/0/missing-full.webp")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Anonymous().GetAsync("/uploads/no-such-folder")).StatusCode);

        // a second image can be moved in front of the first (the main image still comes first in the gallery)
        var second = new MultipartFormDataContent();
        var secondFile = new ByteArrayContent(Jpeg);
        secondFile.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        second.Add(secondFile, "files", "second.jpg");
        var secondImage = Assert.Single(await Data<List<PropertyImageDto>>(await client.PostAsync($"/api/properties/{created.Id}/images", second)));
        var reordered = await Data<List<PropertyImageDto>>(await client.PutAsJsonAsync($"/api/properties/{created.Id}/images/order",
            new ReorderImagesDto { ImageIds = new() { secondImage.Id, images[0].Id } }));
        Assert.Equal(0, reordered.Single(i => i.Id == secondImage.Id).SortOrder);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync($"/api/properties/{created.Id}/images/order",
            new ReorderImagesDto { ImageIds = new() { secondImage.Id } })).StatusCode);
        await client.DeleteAsync($"/api/properties/{created.Id}/images/{secondImage.Id}");

        // replacing an image without sending a file is a clear 400, not a crash
        var noFile = new MultipartFormDataContent { { new StringContent("x"), "other" } };
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PutAsync($"/api/properties/{created.Id}/images/{images[0].Id}", noFile)).StatusCode);

        // another user cannot touch the image
        var stranger = await RegisterAsync();
        Assert.Equal(HttpStatusCode.Forbidden,
            (await WithToken(stranger.AccessToken).DeleteAsync($"/api/properties/{created.Id}/images/{images[0].Id}")).StatusCode);

        // admin can delete the image; the file disappears from disk and from the URL
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/properties/{created.Id}/images/{images[0].Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Anonymous().GetAsync(images[0].Url)).StatusCode);

        await client.DeleteAsync($"/api/properties/{created.Id}");
    }

    [Fact]
    public async Task Admin_can_feature_listings_and_featured_endpoint_returns_them()
    {
        var owner = await RegisterAsync();
        var admin = await LoginAdminAsync();
        var created = await CreatePropertyAsync(admin.AccessToken, "Featured arsa");
        var adminClient = WithToken(admin.AccessToken);

        await adminClient.PostAsync($"/api/admin/properties/{created.Id}/approve", null);
        var feature = await adminClient.PutAsJsonAsync($"/api/admin/properties/{created.Id}/featured", new SetFeaturedDto { IsFeatured = true });
        Assert.Equal(HttpStatusCode.OK, feature.StatusCode);

        var featured = await Data<List<PropertyAdListDto>>(await Anonymous().GetAsync("/api/properties/featured"));
        Assert.Contains(featured, p => p.Id == created.Id && p.Featured);

        // owner cannot feature his own listing
        Assert.Equal(HttpStatusCode.Forbidden,
            (await WithToken(owner.AccessToken).PutAsJsonAsync($"/api/admin/properties/{created.Id}/featured", new SetFeaturedDto { IsFeatured = true })).StatusCode);
    }

    [Fact]
    public async Task Profile_update_keeps_the_verified_email_and_validates_the_phone()
    {
        var auth = await RegisterAsync();
        var client = WithToken(auth.AccessToken);

        var ok = await client.PutAsJsonAsync("/api/users/me",
            new UpdateProfileDto { FullName = "New Name", Email = auth.Email, PhoneNumber = "+994 50 111 22 33" });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal("New Name", (await Data<UserDto>(ok)).FullName);

        var emailChange = await client.PutAsJsonAsync("/api/users/me",
            new UpdateProfileDto { FullName = "New Name", Email = "someone-else@gmail.com" });
        Assert.Equal(HttpStatusCode.BadRequest, emailChange.StatusCode);

        var badPhone = await client.PutAsJsonAsync("/api/users/me",
            new UpdateProfileDto { FullName = "New Name", Email = auth.Email, PhoneNumber = "call me" });
        Assert.Equal(HttpStatusCode.BadRequest, badPhone.StatusCode);

        var me = await Data<UserDto>(await client.GetAsync("/api/users/me"));
        Assert.Equal(auth.Email, me.Email);
    }

    [Fact]
    public async Task User_can_delete_own_account_with_password_and_cannot_log_in_afterwards()
    {
        var auth = await RegisterAsync();
        var client = WithToken(auth.AccessToken);

        var wrongPassword = await client.SendAsync(new HttpRequestMessage(HttpMethod.Delete, "/api/users/me")
        {
            Content = JsonContent.Create(new DeleteAccountDto { Password = "WrongPassw0rd" })
        });
        Assert.Equal(HttpStatusCode.BadRequest, wrongPassword.StatusCode);

        var delete = await client.SendAsync(new HttpRequestMessage(HttpMethod.Delete, "/api/users/me")
        {
            Content = JsonContent.Create(new DeleteAccountDto { Password = "Passw0rd1" })
        });
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        var login = await Anonymous().PostAsJsonAsync("/api/auth/login", new LoginDto { Email = auth.Email, Password = "Passw0rd1" });
        Assert.Equal(HttpStatusCode.Unauthorized, login.StatusCode);

        var refresh = await Anonymous().PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto { RefreshToken = auth.RefreshToken });
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);

        // the address is free again: the person can register anew later
        await RegisterAsync(auth.Email);
    }

    [Fact]
    public async Task Admin_can_delete_a_user_who_then_disappears_from_the_list()
    {
        var user = await RegisterAsync();
        var admin = await LoginAdminAsync();
        var adminClient = WithToken(admin.AccessToken);

        Assert.Equal(HttpStatusCode.NoContent, (await adminClient.DeleteAsync($"/api/admin/users/{user.UserId}")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await adminClient.DeleteAsync($"/api/admin/users/{admin.UserId}")).StatusCode);

        var users = await Data<PagedResult<UserDto>>(await adminClient.GetAsync("/api/admin/users?pageSize=100"));
        Assert.DoesNotContain(users.Items, u => u.Id == user.UserId);
    }

    [Fact]
    public async Task Email_change_needs_the_code_sent_to_the_new_address()
    {
        var auth = await RegisterAsync();
        var client = WithToken(auth.AccessToken);
        var newEmail = $"changed{Guid.NewGuid():N}@gmail.com";

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/users/me/email/request-change",
            new EmailChangeRequestDto { NewEmail = "someone@example.com" })).StatusCode); // not Gmail

        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync("/api/users/me/email/request-change",
            new EmailChangeRequestDto { NewEmail = newEmail })).StatusCode);
        var code = _factory.Services.GetRequiredService<TestEmailService>().TakeToken(newEmail);

        var wrong = await client.PostAsJsonAsync("/api/users/me/email/confirm",
            new EmailChangeConfirmDto { NewEmail = newEmail, Code = code == "000000" ? "000001" : "000000" });
        Assert.Equal(HttpStatusCode.BadRequest, wrong.StatusCode);

        var ok = await client.PostAsJsonAsync("/api/users/me/email/confirm", new EmailChangeConfirmDto { NewEmail = newEmail, Code = code });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal(newEmail, (await Data<UserDto>(ok)).Email);

        // the old address was told about the change
        _factory.Services.GetRequiredService<TestEmailService>().TakeToken(auth.Email);

        Assert.Equal(HttpStatusCode.OK, (await Anonymous().PostAsJsonAsync("/api/auth/login",
            new LoginDto { Email = newEmail, Password = "Passw0rd1" })).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Anonymous().PostAsJsonAsync("/api/auth/login",
            new LoginDto { Email = auth.Email, Password = "Passw0rd1" })).StatusCode);
    }

    [Fact]
    public async Task Contact_messages_are_stored_for_admins_and_bots_are_ignored()
    {
        var subject = "Test " + Guid.NewGuid().ToString("N")[..8];
        var message = new ContactMessageCreateDto
        {
            Name = "Visitor", Phone = "+994 50 123 45 67", Email = "visitor@example.com",
            Subject = subject, Message = "I would like to know more."
        };

        Assert.Equal(HttpStatusCode.Accepted, (await Anonymous().PostAsJsonAsync("/api/contact", message)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Anonymous().PostAsJsonAsync("/api/contact",
            new ContactMessageCreateDto { Name = "x", Phone = "nope", Email = "bad", Subject = "", Message = "" })).StatusCode);

        message.Website = "http://spam.example"; // honeypot
        message.Subject = subject + " bot";
        Assert.Equal(HttpStatusCode.Accepted, (await Anonymous().PostAsJsonAsync("/api/contact", message)).StatusCode);

        var visitor = await RegisterAsync();
        Assert.Equal(HttpStatusCode.Forbidden, (await WithToken(visitor.AccessToken).GetAsync("/api/admin/contact-messages")).StatusCode);

        var admin = WithToken((await LoginAdminAsync()).AccessToken);
        var page = await Data<PagedResult<ContactMessageDto>>(await admin.GetAsync("/api/admin/contact-messages?pageSize=100"));
        var stored = Assert.Single(page.Items, m => m.Subject.StartsWith(subject));
        Assert.Equal(subject, stored.Subject);
        Assert.False(stored.IsRead);

        var read = await Data<ContactMessageDto>(await admin.PutAsync($"/api/admin/contact-messages/{stored.Id}/read", null));
        Assert.True(read.IsRead);
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/admin/contact-messages/{stored.Id}")).StatusCode);
    }

    [Fact]
    public async Task Sitemap_lists_public_pages_and_active_listings_only()
    {
        var admin = await LoginAdminAsync();
        var active = await CreatePropertyAsync(admin.AccessToken, "Sitemap active arsa");
        var archived = await CreatePropertyAsync(admin.AccessToken, "Sitemap archived arsa");
        await WithToken(admin.AccessToken).PutAsJsonAsync($"/api/properties/{archived.Id}/status",
            new PropertyAdStatusChangeDto { Status = PropertyStatus.Archived });

        var response = await Anonymous().GetAsync("/sitemap.xml");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/xml", response.Content.Headers.ContentType?.MediaType);

        var xml = await response.Content.ReadAsStringAsync();
        Assert.Contains("/properties</loc>", xml);
        Assert.DoesNotContain("<loc>/", xml); // every link is absolute, as search engines require
        Assert.Matches("<loc>https?://", xml);
        Assert.Contains($"/properties/{active.Slug}</loc>", xml);
        Assert.DoesNotContain(archived.Slug, xml);
    }

    [Fact]
    public async Task Health_endpoint_answers_without_authentication()
    {
        var response = await Anonymous().GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Weak_new_password_is_rejected_by_validation()
    {
        var auth = await RegisterAsync();
        var response = await WithToken(auth.AccessToken).PutAsJsonAsync("/api/users/me/password",
            new ChangePasswordDto { CurrentPassword = "Passw0rd1", NewPassword = "weak", ConfirmPassword = "weak" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Invalid_query_parameters_return_400()
    {
        Assert.Equal(HttpStatusCode.BadRequest, (await Anonymous().GetAsync("/api/properties?pageSize=1000")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Anonymous().GetAsync("/api/properties?minPrice=10&maxPrice=5")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Anonymous().GetAsync("/api/properties?propertyType=Castle")).StatusCode);
    }
}


/// <summary>Same API, but with the production default: only an Admin may post listings.</summary>
public sealed class AdminOnlyApiFactory : ApiFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureTestServices(services => services.Configure<ModerationOptions>(o => o.AdminOnlyPosting = true));
    }
}

public class AdminOnlyIntegrationTests : IClassFixture<AdminOnlyApiFactory>
{
    private readonly AdminOnlyApiFactory _factory;

    public AdminOnlyIntegrationTests(AdminOnlyApiFactory factory) => _factory = factory;

    private HttpClient WithToken(string? token = null)
    {
        var client = _factory.CreateClient();
        if (token is not null) client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private static async Task<T> Data<T>(HttpResponseMessage response)
        => (await response.Content.ReadFromJsonAsync<ApiResponse<T>>())!.Data!;

    [Fact]
    public async Task Customer_cannot_post_but_admin_can_and_customer_sees_the_result()
    {
        var email = $"customer{Guid.NewGuid():N}@gmail.com";
        var token = await _factory.RequestVerificationAsync(email);

        var customerResponse = await WithToken().PostAsJsonAsync(
            "/api/auth/register", new RegisterDto
            {
                FullName = "Customer",
                Email = email,
                Password = "Passw0rd1",
                ConfirmPassword = "Passw0rd1",
                VerificationToken = token
            });
        Assert.Equal(HttpStatusCode.Created, customerResponse.StatusCode);
        var customer = await Data<AuthResponseDto>(customerResponse);

        var adminLogin = await WithToken().PostAsJsonAsync("/api/auth/login", new LoginDto { Email = ApiFactory.AdminEmail, Password = ApiFactory.AdminPassword });
        var admin = await Data<AuthResponseDto>(adminLogin);

        var cities = await Data<List<CityDto>>(await WithToken().GetAsync("/api/cities"));
        var districts = await Data<List<DistrictDto>>(await WithToken().GetAsync($"/api/districts?cityId={cities[0].Id}"));
        var dto = new PropertyAdCreateDto
        {
            Title = "Admin only arsa",
            Description = "A long enough description for the admin-only test.",
            Address = "Merdakan, Bakü",
            Price = 150_000,
            Area = 600,
            PropertyType = PropertyType.Land,
            Zoning = PropertyZoning.Residential,
            Terrain = TerrainType.Flat,
            RoadAccess = RoadAccessType.AsphaltFrontage,
            Utilities = new List<UtilityType> { UtilityType.Water },
            CityId = cities[0].Id,
            DistrictId = districts[0].Id
        };

        // customer: forbidden
        Assert.Equal(HttpStatusCode.Forbidden, (await WithToken(customer.AccessToken).PostAsJsonAsync("/api/properties", dto)).StatusCode);

        // admin: created and immediately visible (no moderation step for admin's own listings)
        var created = await WithToken(admin.AccessToken).PostAsJsonAsync("/api/properties", dto);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var ad = await Data<PropertyAdGetDto>(created);
        Assert.Equal("Active", ad.Status);

        var list = await Data<PagedResult<PropertyAdListDto>>(await WithToken().GetAsync("/api/properties?search=Admin%20only"));
        Assert.Equal(1, list.TotalCount);

        // customer still cannot edit/delete/upload, but can favorite
        Assert.Equal(HttpStatusCode.Forbidden, (await WithToken(customer.AccessToken).DeleteAsync($"/api/properties/{ad.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.Created, (await WithToken(customer.AccessToken).PostAsync($"/api/favorites/{ad.Id}", null)).StatusCode);
    }

}
