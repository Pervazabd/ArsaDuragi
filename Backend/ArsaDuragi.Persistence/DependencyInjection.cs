using ArsaDuragi.Application.Interfaces.Repositories;
using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Persistence.Services;
using ArsaDuragi.Domain.Entities;
using ArsaDuragi.Persistence.Context;
using ArsaDuragi.Persistence.Repositories;
using ArsaDuragi.Persistence.Seed;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ArsaDuragi.Persistence;

public static class DependencyInjection
{
    public static IServiceCollection AddPersistence(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("Connection string 'DefaultConnection' is missing. See README: Database setup.");

        // Database:Provider = SqlServer (default: LocalDB in development) or Postgres (production).
        var provider = configuration["Database:Provider"];
        if (string.Equals(provider, "Postgres", StringComparison.OrdinalIgnoreCase))
        {
            services.AddDbContext<AppDbContext, PostgresAppDbContext>(options =>
                options.UseNpgsql(ConnectionStrings.ToNpgsql(connectionString), npgsql => npgsql.EnableRetryOnFailure()));
        }
        else
        {
            var minimumTimeout = int.TryParse(configuration["Database:ConnectTimeoutSeconds"], out var seconds) ? seconds : (int?)null;
            var sqlServer = ConnectionStrings.WithMinimumConnectTimeout(connectionString, minimumTimeout);
            services.AddDbContext<AppDbContext>(options =>
                options.UseSqlServer(sqlServer, sql => sql.EnableRetryOnFailure()));
        }

        // AddIdentityCore (not AddIdentity): we only want users/roles/password hashing, NOT cookie authentication.
        services.AddIdentityCore<User>(options =>
        {
            options.User.RequireUniqueEmail = true;

            options.Password.RequiredLength = 8;
            options.Password.RequireDigit = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireUppercase = true;
            options.Password.RequireNonAlphanumeric = false;

            options.Lockout.AllowedForNewUsers = true;
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);

            options.Tokens.PasswordResetTokenProvider = "PasswordReset";
        })
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<AppDbContext>()
            .AddTokenProvider<DataProtectorTokenProvider<User>>("PasswordReset");

        services.Configure<DataProtectionTokenProviderOptions>(options =>
            options.TokenLifespan = TimeSpan.FromMinutes(30));

        // IUnitOfWork and the DbContext are the same scoped object.
        services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<AppDbContext>());

        services.AddScoped<IPropertyAdRepository, PropertyAdRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IFavoriteRepository, FavoriteRepository>();
        services.AddScoped<ICityRepository, CityRepository>();
        services.AddScoped<IDistrictRepository, DistrictRepository>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
        services.AddScoped<IVerificationCodeService, VerificationCodeService>();
        services.AddScoped<IContactMessageRepository, ContactMessageRepository>();

        services.AddScoped<DataSeeder>();
        return services;
    }
}
