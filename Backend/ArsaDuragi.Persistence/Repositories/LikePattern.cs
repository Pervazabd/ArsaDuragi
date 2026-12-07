namespace ArsaDuragi.Persistence.Repositories;

/// <summary>
/// "Contains" search that behaves the same on SQL Server and PostgreSQL: the text is lower-cased on both sides
/// (PostgreSQL's LIKE is case-sensitive) and %, _ and \ are escaped with \ (the ESCAPE character passed to LIKE).
/// </summary>
internal static class LikePattern
{
    public const string Escape = "\\";

    public static string Contains(string search)
        => "%" + search.Trim().ToLowerInvariant()
            .Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_") + "%";
}
