using ArsaDuragi.API.Extensions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.EnvironmentVariables;
using Microsoft.Extensions.Configuration.Memory;
using Xunit;

namespace ArsaDuragi.Tests;

public class AppServiceDefaultsTests
{
    private static readonly string Home = Path.Combine(Path.GetTempPath(), "fake-home");

    private static Func<string, string?> AppServiceEnvironment => name => name switch
    {
        "WEBSITE_SITE_NAME" => "arsaduragi",
        "HOME" => Home,
        _ => null
    };

    /// <summary>Same order as WebApplication.CreateBuilder: appsettings.json, then environment variables.</summary>
    private static ConfigurationManager AppConfiguration()
    {
        var configuration = new ConfigurationManager();
        configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["FileStorage:RootPath"] = "wwwroot/uploads",
            ["ForwardedHeaders:Enabled"] = "false"
        });
        configuration.AddEnvironmentVariables();
        return configuration;
    }

    [Fact]
    public void Nothing_changes_outside_app_service()
    {
        var configuration = AppConfiguration();
        var before = configuration.Sources.Count;

        configuration.AddAppServiceDefaults(_ => null);

        Assert.Equal(before, configuration.Sources.Count);
        Assert.Equal("wwwroot/uploads", configuration["FileStorage:RootPath"]);
        Assert.Null(AppServiceDefaults.For(_ => null));
    }

    [Fact]
    public void On_app_service_persistent_folders_and_the_front_end_are_configured()
    {
        var configuration = AppConfiguration();

        configuration.AddAppServiceDefaults(AppServiceEnvironment);

        Assert.Equal(Path.Combine(Home, "data", "uploads"), configuration["FileStorage:RootPath"]);
        Assert.Equal(Path.Combine(Home, "data", "keys"), configuration["DataProtection:KeysPath"]);
        Assert.Equal("true", configuration["ForwardedHeaders:Enabled"]);
        Assert.Equal("true", configuration["ForwardedHeaders:TrustAllProxies"]);
    }

    [Fact]
    public void Defaults_sit_right_below_environment_variables_so_application_settings_still_win()
    {
        var configuration = AppConfiguration();

        configuration.AddAppServiceDefaults(AppServiceEnvironment);

        var sources = configuration.Sources.ToList();
        var environment = sources.FindLastIndex(s => s is EnvironmentVariablesConfigurationSource);
        Assert.IsType<MemoryConfigurationSource>(sources[environment - 1]);

        // A later source (like an App Service Application setting) overrides a default.
        configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["FileStorage:RootPath"] = "/mnt/photos" });
        Assert.Equal("/mnt/photos", configuration["FileStorage:RootPath"]);
    }
}
