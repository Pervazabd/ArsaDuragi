namespace ArsaDuragi.Application.Common;

/// <summary>
/// Uploaded photos are stored twice: "{id}-full.webp" (gallery, up to 1920 px) and "{id}-thumb.webp" (cards and
/// thumbnails, up to 720 px). Older uploads and the external demo photos have one file only.
/// </summary>
public static class ImageVariants
{
    public const string FullSuffix = "-full.webp";
    public const string ThumbnailSuffix = "-thumb.webp";

    /// <summary>The small copy of an optimized upload (key or URL), or null when the image has none.</summary>
    public static string? ThumbnailOf(string? fullUrlOrKey)
        => fullUrlOrKey is not null && fullUrlOrKey.EndsWith(FullSuffix, StringComparison.OrdinalIgnoreCase)
            ? fullUrlOrKey[..^FullSuffix.Length] + ThumbnailSuffix
            : null;

    /// <summary>The thumbnail when there is one, otherwise the image itself.</summary>
    public static string? SmallestOf(string? urlOrKey) => ThumbnailOf(urlOrKey) ?? urlOrKey;
}
