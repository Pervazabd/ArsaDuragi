using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace ArsaDuragi.Tests;

/// <summary>The API with a (fake) React build next to it, as in the single App Service deployment.</summary>
public sealed class SpaApiFactory : ApiFactory
{
    public const string IndexMarker = "<!-- arsa-spa-index -->";

    public string SpaRoot { get; } = Path.Combine(Path.GetTempPath(), "arsa-spa-" + Guid.NewGuid().ToString("N"));

    public SpaApiFactory()
    {
        Directory.CreateDirectory(Path.Combine(SpaRoot, "assets"));
        File.WriteAllText(Path.Combine(SpaRoot, "index.html"), $"<!doctype html><html><body>{IndexMarker}</body></html>");
        File.WriteAllText(Path.Combine(SpaRoot, "assets", "app-abc123.js"), "console.log('app');");
        File.WriteAllText(Path.Combine(SpaRoot, "robots.txt"), "User-agent: *");
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["Spa:RootPath"] = SpaRoot }));
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        try { Directory.Delete(SpaRoot, true); } catch (IOException) { }
    }
}

public class SpaHostingTests : IClassFixture<SpaApiFactory>
{
    private readonly SpaApiFactory _factory;

    public SpaHostingTests(SpaApiFactory factory) => _factory = factory;

    [Theory]
    [InlineData("/")]
    [InlineData("/properties")]
    [InlineData("/properties/123")]
    [InlineData("/admin/listings")]
    public async Task Website_routes_return_index_html_and_are_not_cached(string path)
    {
        var response = await _factory.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        Assert.Contains(SpaApiFactory.IndexMarker, await response.Content.ReadAsStringAsync());
        Assert.True(response.Headers.CacheControl?.NoCache);
    }

    [Fact]
    public async Task Built_assets_are_served_with_a_long_cache()
    {
        var client = _factory.CreateClient();

        var asset = await client.GetAsync("/assets/app-abc123.js");
        Assert.Equal(HttpStatusCode.OK, asset.StatusCode);
        Assert.Contains("immutable", asset.Headers.CacheControl?.ToString());

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/robots.txt")).StatusCode);
    }

    [Theory]
    [InlineData("/api/does-not-exist")]
    [InlineData("/api/properties/123/no-such-action")]
    public async Task Unknown_api_addresses_are_a_json_404_not_the_website(string path)
    {
        var response = await _factory.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        Assert.DoesNotContain(SpaApiFactory.IndexMarker, await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("/uploads/properties/1/missing-full.webp")]
    [InlineData("/uploads/properties/1")]
    [InlineData("/assets/missing.js")]
    [InlineData("/missing.png")]
    public async Task Missing_files_and_images_are_404_not_the_website(string path)
    {
        var response = await _factory.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.DoesNotContain(SpaApiFactory.IndexMarker, await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Real_api_endpoints_still_answer()
    {
        var client = _factory.CreateClient();

        var cities = await client.GetAsync("/api/cities");
        Assert.Equal(HttpStatusCode.OK, cities.StatusCode);
        Assert.Equal("application/json", cities.Content.Headers.ContentType?.MediaType);

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health")).StatusCode);
    }
}
