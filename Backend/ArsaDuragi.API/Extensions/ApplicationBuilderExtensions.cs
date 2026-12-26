using ArsaDuragi.API.Common;
using ArsaDuragi.API.Middlewares;
using ArsaDuragi.Infrastructure.FileStorage;
using ArsaDuragi.Persistence.Context;
using ArsaDuragi.Persistence.Seed;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Options;

namespace ArsaDuragi.API.Extensions;

public static class ApplicationBuilderExtensions
{
    /// <summary>Applies migrations (Development/Testing by default) and runs the idempotent seeder.</summary>
    public static async Task InitializeDatabaseAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var services = scope.ServiceProvider;
        var db = services.GetRequiredService<AppDbContext>();

        var autoMigrate = app.Configuration.GetValue<bool?>("Database:AutoMigrate")
                          ?? (app.Environment.IsDevelopment() || app.Environment.IsEnvironment("Testing"));

        if (autoMigrate)
        {
            if (db.Database.IsRelational())
            {
                if (!db.Database.GetMigrations().Any())
                    throw new InvalidOperationException(
                        "No EF Core migration exists yet. Create it once with: " +
                        "dotnet ef migrations add InitialCreate --project ArsaDuragi.Persistence --startup-project ArsaDuragi.API --output-dir Migrations");

                await db.Database.MigrateAsync();
            }
            else
            {
                await db.Database.EnsureCreatedAsync(); // in-memory provider used by the integration tests
            }
        }

        await services.GetRequiredService<DataSeeder>().SeedAsync();
    }

    public static WebApplication UseApiPipeline(this WebApplication app)
    {
        // Before anything that looks at the client IP or scheme (rate limiting, HTTPS redirection).
        if (app.Configuration.GetValue<bool>("ForwardedHeaders:Enabled"))
            app.UseForwardedHeaders();
        app.UseMiddleware<TrustedProxyClientIpMiddleware>();
        app.UseMiddleware<SecurityHeadersMiddleware>();

        // Catches exceptions thrown by everything below it.
        app.UseMiddleware<ExceptionMiddleware>();

        if (!app.Environment.IsDevelopment() && !app.Environment.IsEnvironment("Testing"))
        {
            app.UseHsts(); // browsers then use HTTPS only (sent on HTTPS responses)
            app.UseHttpsRedirection();
        }

        MapLocalUploads(app);

        // The React build (index.html + assets), when it is deployed next to the API.
        var spaFiles = FindSpaFiles(app);
        if (spaFiles is not null)
        {
            app.UseStaticFiles(new StaticFileOptions
            {
                FileProvider = spaFiles,
                OnPrepareResponse = ctx => SetSpaHeaders(ctx.Context.Response, ctx.File.Name, ctx.Context.Request.Path)
            });
        }

        app.UseCors(ServiceCollectionExtensions.CorsPolicy);
        app.UseRateLimiter();
        app.UseAuthentication();
        app.UseAuthorization();

        if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Swagger:Enabled"))
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }

        // For the hosting platform's health check. Deliberately does not touch the database, so a free
        // serverless database (Neon) can still go to sleep between visits.
        app.MapGet("/health", () => Results.Ok(new { status = "ok" })).ExcludeFromDescription();

        app.MapControllers();

        // An unknown API address is a JSON 404 - it must never be answered with the website's HTML.
        RequestDelegate apiNotFound = context =>
            ApiResponseWriter.WriteAsync(context.Response, StatusCodes.Status404NotFound, "API endpoint not found.");
        app.MapFallback("/api/{**path}", apiNotFound);

        // Every other address without a file extension (/properties/123, /admin, ...) gets index.html,
        // so client-side routes work when opened directly or reloaded. Missing files (/x.js) stay 404.
        if (spaFiles is not null)
        {
            app.MapFallbackToFile("index.html", new StaticFileOptions
            {
                FileProvider = spaFiles,
                OnPrepareResponse = ctx => SetSpaHeaders(ctx.Context.Response, ctx.File.Name, ctx.Context.Request.Path)
            });
        }

        return app;
    }

    /// <summary>
    /// The folder with the React build: Spa:RootPath when set (relative to the content root or absolute),
    /// otherwise wwwroot. Null when there is no index.html there (development with the Vite server, API tests).
    /// </summary>
    private static PhysicalFileProvider? FindSpaFiles(WebApplication app)
    {
        var configured = app.Configuration["Spa:RootPath"];
        var root = string.IsNullOrWhiteSpace(configured)
            ? app.Environment.WebRootPath
            : Path.GetFullPath(Path.Combine(app.Environment.ContentRootPath, configured));

        return !string.IsNullOrEmpty(root) && File.Exists(Path.Combine(root, "index.html"))
            ? new PhysicalFileProvider(root)
            : null;
    }

    private static void SetSpaHeaders(HttpResponse response, string fileName, PathString path)
    {
        response.Headers["X-Content-Type-Options"] = "nosniff";
        if (string.Equals(fileName, "index.html", StringComparison.OrdinalIgnoreCase))
            response.Headers.CacheControl = "no-cache"; // a new deploy is picked up at once
        else if (path.StartsWithSegments("/assets"))
            response.Headers.CacheControl = "public, max-age=31536000, immutable"; // Vite puts a content hash in these names
    }

    /// <summary>
    /// Local image storage: FileStorage:RootPath (which may live outside the app, e.g. /home/data/uploads on Azure)
    /// is served under FileStorage:RequestPath. Anything under that path that is not a stored file is a 404:
    /// it never falls through to the API or to the website.
    /// </summary>
    private static void MapLocalUploads(WebApplication app)
    {
        if (string.Equals(app.Configuration["FileStorage:Provider"], "S3", StringComparison.OrdinalIgnoreCase))
            return; // photos are served by the bucket

        var options = app.Services.GetRequiredService<IOptions<FileStorageOptions>>().Value;
        var root = options.ResolveRoot(app.Environment.ContentRootPath);
        Directory.CreateDirectory(Path.Combine(root, "properties"));

        app.Map(new PathString("/" + options.RequestPath.Trim('/')), uploads =>
        {
            uploads.UseStaticFiles(new StaticFileOptions
            {
                FileProvider = new PhysicalFileProvider(root),
                OnPrepareResponse = ctx =>
                {
                    var headers = ctx.Context.Response.Headers;
                    headers["X-Content-Type-Options"] = "nosniff";
                    // Every upload gets a new random file name that is never reused, so browsers may keep it for a year.
                    headers.CacheControl = "public, max-age=31536000, immutable";
                }
            });
            uploads.Run(context =>
            {
                context.Response.StatusCode = StatusCodes.Status404NotFound;
                return Task.CompletedTask;
            });
        });
    }
}
