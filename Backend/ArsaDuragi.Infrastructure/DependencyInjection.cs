using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Application.Interfaces.Storage;
using ArsaDuragi.Infrastructure.Email;
using ArsaDuragi.Infrastructure.FileStorage;
using ArsaDuragi.Infrastructure.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ArsaDuragi.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));
        services.Configure<FileStorageOptions>(configuration.GetSection(FileStorageOptions.SectionName));
        services.Configure<EmailOptions>(configuration.GetSection(EmailOptions.SectionName));

        services.AddHttpContextAccessor();

        services.AddSingleton<IJwtService, JwtService>();
        // FileStorage:Provider = Local (default, wwwroot/uploads) or S3 (Cloudflare R2 in production).
        if (string.Equals(configuration["FileStorage:Provider"], "S3", StringComparison.OrdinalIgnoreCase))
        {
            services.Configure<S3StorageOptions>(configuration.GetSection(S3StorageOptions.SectionName));
            services.AddSingleton<IFileStorageService, S3FileStorageService>();
        }
        else
        {
            services.AddSingleton<IFileStorageService, LocalFileStorageService>();
        }
        services.AddSingleton<IEmailService, EmailService>();

        // Keys protect password-reset tokens. Keep them on a persistent disk when one is configured
        // (DataProtection:KeysPath), so a restart or redeploy does not invalidate tokens already sent.
        var dataProtection = services.AddDataProtection();
        var keysPath = configuration["DataProtection:KeysPath"];
        if (!string.IsNullOrWhiteSpace(keysPath))
            dataProtection.PersistKeysToFileSystem(new DirectoryInfo(keysPath));

        return services;
    }
}
