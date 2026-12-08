using Microsoft.EntityFrameworkCore;

namespace ArsaDuragi.Persistence.Context;

/// <summary>
/// The same model on PostgreSQL (production on Render + Neon). It exists only so PostgreSQL gets its own
/// migrations (Migrations/Postgres, snapshot included); SQL Server keeps using AppDbContext and the original migrations.
/// New PostgreSQL migration (with Database__Provider=Postgres and a PostgreSQL connection string set):
///   dotnet ef migrations add Name --context PostgresAppDbContext --project ArsaDuragi.Persistence
///     --startup-project ArsaDuragi.API --output-dir Migrations/Postgres
/// The rest of the code always asks for AppDbContext.
/// </summary>
public sealed class PostgresAppDbContext : AppDbContext
{
    public PostgresAppDbContext(DbContextOptions<PostgresAppDbContext> options) : base(options) { }
}
