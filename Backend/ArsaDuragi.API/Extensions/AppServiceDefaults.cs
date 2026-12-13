using Microsoft.Extensions.Configuration.EnvironmentVariables;
using Microsoft.Extensions.Configuration.Memory;

namespace ArsaDuragi.API.Extensions;

/// <summary>
/// Settings that are always right on Azure App Service (Linux), applied only there: the platform sets
/// WEBSITE_SITE_NAME and HOME (/home, the app's persistent disk). They are placed right below the environment
/// variables, so they beat appsettings*.json but any App Service "Application setting" still overrides them.
/// Locally, in Docker and in the tests nothing changes.
/// </summary>
public static class AppServiceDefaults
{
    /// <summary>The defaults for this environment, or null when not running on App Service.</summary>
    public static IReadOnlyDictionary<string, string?>? For(Func<string, string?> getEnvironmentVariable)
    {
        var siteName = getEnvironmentVariable("WEBSITE_SITE_NAME");
        var home = getEnvironmentVariable("HOME");
        if (string.IsNullOrWhiteSpace(siteName) || string.IsNullOrWhiteSpace(home)) return null;

        var data = Path.Combine(home, "data"); // outside /home/site/wwwroot, so a new deploy never touches it
        return new Dictionary<string, string?>
        {
            // Photos and the data-protection keys (password-reset tokens) must survive deploys and restarts.
            ["FileStorage:RootPath"] = Path.Combine(data, "uploads"),
            ["DataProtection:KeysPath"] = Path.Combine(data, "keys"),
            // HTTPS ends at the App Service front end, and the app is reachable only through it: trust it, so the
            // real scheme (Secure cookies, HTTPS redirect) and the visitor's IP (rate limits) are seen.
            ["ForwardedHeaders:Enabled"] = "true",
            ["ForwardedHeaders:TrustAllProxies"] = "true",
            // A paused serverless Azure SQL database (free offer) needs time to wake up on the first request.
            ["Database:ConnectTimeoutSeconds"] = "60",
        };
    }

    public static void AddAppServiceDefaults(this ConfigurationManager configuration)
        => configuration.AddAppServiceDefaults(Environment.GetEnvironmentVariable);

    public static void AddAppServiceDefaults(this IConfigurationBuilder configuration, Func<string, string?> getEnvironmentVariable)
    {
        var defaults = For(getEnvironmentVariable);
        if (defaults is null) return;

        var source = new MemoryConfigurationSource { InitialData = defaults };
        var sources = configuration.Sources;

        // The plain (unprefixed) environment variables carry App Service's Application settings: go right below them.
        for (var i = sources.Count - 1; i >= 0; i--)
        {
            if (sources[i] is EnvironmentVariablesConfigurationSource { Prefix: null or "" })
            {
                sources.Insert(i, source);
                return;
            }
        }
        sources.Add(source);
    }
}
