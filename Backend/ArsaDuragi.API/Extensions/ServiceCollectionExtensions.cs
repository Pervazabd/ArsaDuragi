using System.Net;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using ArsaDuragi.API.Common;
using ArsaDuragi.API.Filters;
using ArsaDuragi.API.Services;
using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

namespace ArsaDuragi.API.Extensions;

public static class ServiceCollectionExtensions
{
    public const string CorsPolicy = "Frontend";
    public const string AuthRateLimitPolicy = "auth";
    public const string ContactRateLimitPolicy = "contact";

    public static IServiceCollection AddApiServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.Configure<ModerationOptions>(configuration.GetSection(ModerationOptions.SectionName));
        services.Configure<ArsaDuragi.Application.Services.ContactOptions>(options =>
        {
            configuration.GetSection(ArsaDuragi.Application.Services.ContactOptions.SectionName).Bind(options);
            // By default the admin account's address gets a copy of every contact message.
            if (string.IsNullOrWhiteSpace(options.NotifyEmail)) options.NotifyEmail = configuration["Seed:AdminEmail"];
        });

        AddControllers(services);
        AddJwtAuthentication(services, configuration);
        services.AddAuthorization();
        AddCors(services, configuration);
        AddForwardedHeaders(services, configuration);
        AddRateLimiting(services, configuration);
        AddSwagger(services);

        return services;
    }

    private static void AddControllers(IServiceCollection services)
    {
        services.AddControllers(options => options.Filters.Add<ValidationFilter>())
            .AddJsonOptions(options =>
            {
                // enums travel as readable strings: "Residential" instead of 1
                options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
            })
            .ConfigureApiBehaviorOptions(options =>
            {
                // model-binding problems (bad JSON, "propertyType=abc") use the same envelope as everything else
                options.InvalidModelStateResponseFactory = context =>
                {
                    var errors = context.ModelState
                        .Where(e => e.Value?.Errors.Count > 0)
                        .SelectMany(e => e.Value!.Errors.Select(x =>
                            string.IsNullOrWhiteSpace(x.ErrorMessage) ? $"{e.Key}: invalid value." : $"{e.Key}: {x.ErrorMessage}"))
                        .ToList();
                    return new BadRequestObjectResult(ApiResponse<object?>.Fail("Request is invalid.", errors));
                };
            });
    }

    private static void AddJwtAuthentication(IServiceCollection services, IConfiguration configuration)
    {
        var jwt = configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>() ?? new JwtSettings();
        jwt.EnsureValid();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false; // keep claim names exactly as written in the token ("sub", "role")
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Secret)),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = "name",
                    RoleClaimType = "role"
                };

                options.Events = new JwtBearerEvents
                {
                    OnChallenge = context =>
                    {
                        context.HandleResponse(); // we write the response ourselves
                        return ApiResponseWriter.WriteAsync(context.Response, StatusCodes.Status401Unauthorized,
                            "Authentication is required, or the token is invalid or expired.");
                    },
                    OnForbidden = context => ApiResponseWriter.WriteAsync(context.Response, StatusCodes.Status403Forbidden,
                        "You do not have permission to perform this action.")
                };
            });
    }

    private static void AddCors(IServiceCollection services, IConfiguration configuration)
    {
        var origins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() is { Length: > 0 } configured
            ? configured
            : new[] { "http://localhost:5173" }; // default Vite dev server

        services.AddCors(options => options.AddPolicy(CorsPolicy, policy =>
            // AllowCredentials: the browser must send the HttpOnly refresh-token cookie to /api/auth/refresh.
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));
    }

    /// <summary>
    /// Behind nginx / IIS / a load balancer every request seems to come from the proxy's IP, so the per-IP
    /// login rate limit would be shared by all visitors. With ForwardedHeaders:Enabled=true the real client IP is
    /// read from X-Forwarded-For, but only when the request comes from a trusted proxy (loopback by default,
    /// plus ForwardedHeaders:KnownProxies) - otherwise anyone could fake the header to dodge the limit.
    /// </summary>
    private static void AddForwardedHeaders(IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

            // On platforms such as Render the API is reachable only through the platform's load balancer,
            // whose addresses are not published: trust it, so HTTPS (Secure cookies) and the caller's IP are seen.
            if (configuration.GetValue<bool>("ForwardedHeaders:TrustAllProxies"))
            {
                options.KnownNetworks.Clear();
                options.KnownProxies.Clear();
            }
            foreach (var proxy in configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? Array.Empty<string>())
            {
                if (IPAddress.TryParse(proxy, out var address)) options.KnownProxies.Add(address);
            }

            // e.g. "172.16.0.0/12" for a proxy container on a Docker network
            foreach (var network in configuration.GetSection("ForwardedHeaders:KnownNetworks").Get<string[]>() ?? Array.Empty<string>())
            {
                var parts = network.Split('/');
                if (parts.Length == 2 && IPAddress.TryParse(parts[0], out var prefix) && int.TryParse(parts[1], out var length))
                    options.KnownNetworks.Add(new Microsoft.AspNetCore.HttpOverrides.IPNetwork(prefix, length));
            }
        });
    }

    /// <summary>
    /// Requests that make the API send an e-mail (verification codes, contact notifications). Each one uses the
    /// SMTP account's daily quota (Gmail: about 500 a day), so they get their own, tighter limits.
    /// </summary>
    private static readonly string[] EmailSendingPaths =
    {
        "/api/auth/register/request-verification",
        "/api/auth/forgot-password",
        "/api/users/me/email/request-change",
        "/api/contact"
    };

    private static bool SendsEmail(HttpContext context)
        => HttpMethods.IsPost(context.Request.Method) &&
           EmailSendingPaths.Any(path => context.Request.Path.Equals(path, StringComparison.OrdinalIgnoreCase));

    private static string ClientIp(HttpContext context) => context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    private static void AddRateLimiting(IServiceCollection services, IConfiguration configuration)
    {
        var permitLimit = configuration.GetValue<int?>("RateLimiting:AuthPermitLimit") ?? 10;
        var contactPermitLimit = configuration.GetValue<int?>("RateLimiting:ContactPermitLimit") ?? 5;
        var generalPermitLimit = configuration.GetValue<int?>("RateLimiting:GeneralPermitLimit") ?? 300;
        var emailPerIpLimit = configuration.GetValue<int?>("RateLimiting:EmailPerIpLimit") ?? 5;
        var emailHourlyLimit = configuration.GetValue<int?>("RateLimiting:EmailHourlyLimit") ?? 60;

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = (context, _) => new ValueTask(ApiResponseWriter.WriteAsync(context.HttpContext.Response,
                StatusCodes.Status429TooManyRequests, "Too many requests. Please wait a little and try again."));

            options.GlobalLimiter = PartitionedRateLimiter.CreateChained(
                // Every API call: N per minute per IP address (scraping, brute force on any endpoint).
                PartitionedRateLimiter.Create<HttpContext, string>(context =>
                    context.Request.Path.StartsWithSegments("/api")
                        ? RateLimitPartition.GetFixedWindowLimiter("api:" + ClientIp(context), _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = generalPermitLimit,
                            Window = TimeSpan.FromMinutes(1),
                            QueueLimit = 0
                        })
                        : RateLimitPartition.GetNoLimiter("other")),
                // E-mail sending, per IP: a few per 15 minutes (one person never needs more).
                PartitionedRateLimiter.Create<HttpContext, string>(context =>
                    SendsEmail(context)
                        ? RateLimitPartition.GetFixedWindowLimiter("email:" + ClientIp(context), _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = emailPerIpLimit,
                            Window = TimeSpan.FromMinutes(15),
                            QueueLimit = 0
                        })
                        : RateLimitPartition.GetNoLimiter("other")),
                // E-mail sending, whole site: caps what an attacker with many IP addresses can burn of the SMTP quota.
                PartitionedRateLimiter.Create<HttpContext, string>(context =>
                    SendsEmail(context)
                        ? RateLimitPartition.GetFixedWindowLimiter("email:all", _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = emailHourlyLimit,
                            Window = TimeSpan.FromHours(1),
                            QueueLimit = 0
                        })
                        : RateLimitPartition.GetNoLimiter("other")));
            // login / register / refresh: N requests per minute per IP address (slows down password guessing)
            options.AddPolicy(AuthRateLimitPolicy, httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = permitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));

            // The contact form has its own budget, so sending messages never uses up the visitor's login attempts.
            options.AddPolicy(ContactRateLimitPolicy, httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = contactPermitLimit,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0
                    }));
        });
    }

    private static void AddSwagger(IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo { Title = "ArsaDuragi API", Version = "v1" });

            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description = "Paste the accessToken returned by /api/auth/login (without the word 'Bearer')."
            });

            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
                    Array.Empty<string>()
                }
            });
        });
    }
}
