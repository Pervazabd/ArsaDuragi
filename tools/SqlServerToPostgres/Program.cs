using Microsoft.Data.SqlClient;
using Npgsql;

// Copies every table of the old SQL Server database into the PostgreSQL database created by the API's migrations.
// Usage (see README.md next to this file):
//   dotnet run --project tools/SqlServerToPostgres -- --source "<SQL Server connection string>" --target "<PostgreSQL connection string>"
// The target's existing rows (seeded roles, admin, districts, demo listings) are deleted first, after a confirmation.

// Parents before children, so every foreign key already exists when a row is inserted.
string[] tables =
{
    "AspNetRoles", "AspNetUsers", "AspNetRoleClaims", "AspNetUserClaims", "AspNetUserLogins", "AspNetUserRoles",
    "AspNetUserTokens", "Cities", "Districts", "PropertyAds", "PropertyImages", "Favorites", "ContactMessages",
    "RefreshTokens"
};
// Short-lived 6-digit codes are not worth moving; the table is only emptied.
string[] emptiedOnly = { "EmailVerificationCodes" };

var source = Arg("--source");
var target = Arg("--target");
var assumeYes = args.Contains("--yes");
if (source is null || target is null)
{
    Console.WriteLine("Usage: dotnet run -- --source \"<SQL Server connection string>\" --target \"<PostgreSQL connection string>\" [--yes]");
    return 1;
}

await using var sql = new SqlConnection(source);
await using var pg = new NpgsqlConnection(target);
await sql.OpenAsync();
await pg.OpenAsync();
Console.WriteLine($"Source: {sql.DataSource} / {sql.Database}");
Console.WriteLine($"Target: {pg.Host}:{pg.Port} / {pg.Database}");

foreach (var table in tables.Concat(emptiedOnly))
{
    if ((await TargetColumnsAsync(table)).Count == 0)
    {
        Console.WriteLine($"Table \"{table}\" does not exist in PostgreSQL. Start the API once against this database (it applies the migrations), then run this tool again.");
        return 1;
    }
}

if (!assumeYes)
{
    Console.Write("ALL rows in the PostgreSQL tables above will be replaced by the SQL Server data. Continue? (yes/no): ");
    if (!string.Equals(Console.ReadLine()?.Trim(), "yes", StringComparison.OrdinalIgnoreCase))
    {
        Console.WriteLine("Cancelled. Nothing was changed.");
        return 1;
    }
}

await using var tx = await pg.BeginTransactionAsync();
try
{
    var all = string.Join(", ", tables.Concat(emptiedOnly).Select(Quote));
    await using (var truncate = new NpgsqlCommand($"TRUNCATE {all} RESTART IDENTITY CASCADE", pg, tx))
        await truncate.ExecuteNonQueryAsync();

    foreach (var table in tables)
    {
        var targetColumns = await TargetColumnsAsync(table, tx);
        var sourceColumns = await SourceColumnsAsync(table);
        if (sourceColumns.Count == 0)
        {
            Console.WriteLine($"  {table,-18} not in SQL Server, skipped");
            continue;
        }

        var columns = targetColumns.Where(sourceColumns.Contains).ToList();
        var missing = targetColumns.Where(c => !sourceColumns.Contains(c)).ToList();
        if (missing.Count > 0)
            Console.WriteLine($"  {table,-18} columns only in PostgreSQL (left at their default): {string.Join(", ", missing)}");

        var select = $"SELECT {string.Join(", ", columns.Select(c => $"[{c}]"))} FROM [dbo].[{table}]";
        var insert = $"INSERT INTO {Quote(table)} ({string.Join(", ", columns.Select(Quote))}) " +
                     $"VALUES ({string.Join(", ", columns.Select((_, i) => "$" + (i + 1)))})";

        var count = 0;
        await using (var read = new SqlCommand(select, sql))
        await using (var reader = await read.ExecuteReaderAsync())
        {
            while (await reader.ReadAsync())
            {
                await using var write = new NpgsqlCommand(insert, pg, tx);
                for (var i = 0; i < columns.Count; i++)
                    write.Parameters.Add(new NpgsqlParameter { Value = ForPostgres(reader.GetValue(i)) });
                await write.ExecuteNonQueryAsync();
                count++;
            }
        }

        // Rows kept their ids: move the identity sequence past the highest one, so new rows get free ids.
        if (columns.Contains("Id") && await IsIdentityAsync(table, tx))
        {
            await using var reset = new NpgsqlCommand(
                $"SELECT setval(pg_get_serial_sequence('{Quote(table)}', 'Id'), COALESCE((SELECT MAX(\"Id\") FROM {Quote(table)}), 0) + 1, false)",
                pg, tx);
            await reset.ExecuteScalarAsync();
        }

        Console.WriteLine($"  {table,-18} {count} rows");
    }

    await tx.CommitAsync();
    Console.WriteLine("Done. Photos are not in the database: copy the upload folder (wwwroot/uploads) yourself if it moved.");
    return 0;
}
catch (Exception ex)
{
    await tx.RollbackAsync();
    Console.WriteLine();
    Console.WriteLine("FAILED, nothing was changed in PostgreSQL (the transaction was rolled back):");
    Console.WriteLine(ex.Message);
    return 1;
}

string? Arg(string name)
{
    var index = Array.IndexOf(args, name);
    return index >= 0 && index + 1 < args.Length ? args[index + 1] : null;
}

static string Quote(string identifier) => "\"" + identifier.Replace("\"", "\"\"") + "\"";

// SQL Server datetime2 has no time zone; the API always stored UTC. PostgreSQL's timestamptz needs that said explicitly.
static object ForPostgres(object value) => value switch
{
    DBNull => DBNull.Value,
    DateTime d => DateTime.SpecifyKind(d, DateTimeKind.Utc),
    DateTimeOffset o => o.ToUniversalTime(),
    _ => value
};

async Task<List<string>> TargetColumnsAsync(string table, NpgsqlTransaction? transaction = null)
{
    await using var cmd = new NpgsqlCommand(
        "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position",
        pg, transaction);
    cmd.Parameters.Add(new NpgsqlParameter { Value = table });
    var result = new List<string>();
    await using var reader = await cmd.ExecuteReaderAsync();
    while (await reader.ReadAsync()) result.Add(reader.GetString(0));
    return result;
}

async Task<HashSet<string>> SourceColumnsAsync(string table)
{
    await using var cmd = new SqlCommand(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = @table", sql);
    cmd.Parameters.AddWithValue("@table", table);
    var result = new HashSet<string>(StringComparer.Ordinal);
    await using var reader = await cmd.ExecuteReaderAsync();
    while (await reader.ReadAsync()) result.Add(reader.GetString(0));
    return result;
}

async Task<bool> IsIdentityAsync(string table, NpgsqlTransaction transaction)
{
    await using var cmd = new NpgsqlCommand(
        "SELECT pg_get_serial_sequence($1, 'Id') IS NOT NULL", pg, transaction);
    cmd.Parameters.Add(new NpgsqlParameter { Value = Quote(table) });
    return (bool)(await cmd.ExecuteScalarAsync())!;
}
