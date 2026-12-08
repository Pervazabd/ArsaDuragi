using Microsoft.EntityFrameworkCore;

namespace ArsaDuragi.Persistence.Context;

/// <summary>
/// The same model on PostgreSQL (production on Render + Neon). It exists only so PostgreSQL gets its own
/// migrations (Migrations/Postgres); SQL Server keeps using AppDbContext and the original migrations.
/// The rest of the code always asks for AppDbContext.
/// </summary>
public sealed class PostgresAppDbContext : AppDbContext
{
    public PostgresAppDbContext(DbContextOptions<PostgresAppDbContext> options) : base(options) { }
}
