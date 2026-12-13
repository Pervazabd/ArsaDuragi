using Microsoft.Data.SqlClient;
using Npgsql;

namespace ArsaDuragi.Persistence.Context;

public static class ConnectionStrings
{
    /// <summary>
    /// Raises the SQL Server "Connect Timeout" to at least <paramref name="seconds"/> (never lowers it): a paused
    /// serverless Azure SQL database needs up to about a minute to wake up. Null or 0 leaves the string unchanged.
    /// </summary>
    public static string WithMinimumConnectTimeout(string connectionString, int? seconds)
    {
        if (seconds is not > 0) return connectionString;

        var builder = new SqlConnectionStringBuilder(connectionString);
        if (builder.ConnectTimeout >= seconds.Value) return connectionString;

        builder.ConnectTimeout = seconds.Value;
        return builder.ConnectionString;
    }

    /// <summary>
    /// Neon / Render show the database as a URL (postgresql://user:pass@host/db?sslmode=require);
    /// Npgsql wants "Host=...;Username=...". Accepts both forms.
    /// </summary>
    public static string ToNpgsql(string value)
    {
        if (!value.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
            !value.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
            return value;

        var uri = new Uri(value);
        var userInfo = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
            SslMode = SslMode.Require
        };

        foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var parts = pair.Split('=', 2);
            var key = Uri.UnescapeDataString(parts[0]).ToLowerInvariant();
            var val = parts.Length > 1 ? Uri.UnescapeDataString(parts[1]) : string.Empty;
            if (key == "sslmode" && Enum.TryParse<SslMode>(val.Replace("-", ""), true, out var mode)) builder.SslMode = mode;
        }

        return builder.ConnectionString;
    }
}
