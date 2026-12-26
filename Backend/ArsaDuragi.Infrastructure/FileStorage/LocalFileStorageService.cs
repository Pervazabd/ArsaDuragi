using System.Text.RegularExpressions;
using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Exceptions;
using ArsaDuragi.Application.Interfaces.Storage;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace ArsaDuragi.Infrastructure.FileStorage;

/// <summary>
/// Stores images on local disk under FileStorage:RootPath/properties/{propertyId}/{random-guid}-full.webp (+ -thumb.webp).
/// Security rules: the uploaded file NAME is never used; the real file signature is checked; size is enforced while
/// reading; the photo is re-encoded (nothing but the picture survives); paths are verified to stay inside the root.
/// </summary>
public sealed class LocalFileStorageService : IFileStorageService
{
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp" };
    private static readonly Regex SafeFolder = new("^[a-z0-9]+(/[a-z0-9_-]+)*$", RegexOptions.Compiled);

    private readonly FileStorageOptions _options;
    private readonly string _root;

    public LocalFileStorageService(IOptions<FileStorageOptions> options, IHostEnvironment env)
    {
        _options = options.Value;
        _root = _options.ResolveRoot(env.ContentRootPath);
    }

    public async Task<StoredFileResult> SaveImageAsync(Stream content, string originalFileName, string folder, CancellationToken ct = default)
    {
        // 1) cheap checks first
        var claimedExtension = Path.GetExtension(originalFileName ?? string.Empty).ToLowerInvariant();
        if (!AllowedExtensions.Contains(claimedExtension))
            throw new BadRequestException("Only JPEG, PNG and WebP images are allowed.");

        var cleanFolder = folder.Trim('/').ToLowerInvariant();
        if (!SafeFolder.IsMatch(cleanFolder))
            throw new ArgumentException("Unsafe storage folder.", nameof(folder));

        // 2) real file signature, size limit, then resize + re-encode as WebP (large + thumbnail)
        var image = await ImageUpload.ReadOptimizedAsync(content, originalFileName, ct);

        // 3) store under server-generated names
        var id = Guid.NewGuid().ToString("N");
        var objectKey = $"{cleanFolder}/{id}{ImageVariants.FullSuffix}";
        var fullPath = ResolvePath(objectKey);
        var thumbnailPath = ResolvePath(ImageVariants.ThumbnailOf(objectKey)!);
        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);

        try
        {
            await File.WriteAllBytesAsync(fullPath, image.Full, ct);
            await File.WriteAllBytesAsync(thumbnailPath, image.Thumbnail, ct);
        }
        catch
        {
            TryDelete(fullPath); // never keep half of an upload
            TryDelete(thumbnailPath);
            throw;
        }

        return new StoredFileResult(objectKey, $"{_options.RequestPath.TrimEnd('/')}/{objectKey}");
    }

    public Task DeleteAsync(string? objectKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(objectKey)) return Task.CompletedTask;

        string fullPath;
        try { fullPath = ResolvePath(objectKey); }
        catch (InvalidOperationException) { return Task.CompletedTask; } // a tampered key is ignored, never followed

        TryDelete(fullPath);
        if (ImageVariants.ThumbnailOf(objectKey) is { } thumbnailKey)
            TryDelete(ResolvePath(thumbnailKey));

        // remove the per-listing folder when it became empty
        var dir = Path.GetDirectoryName(fullPath);
        try
        {
            if (dir is not null && dir != _root && Directory.Exists(dir) && !Directory.EnumerateFileSystemEntries(dir).Any())
                Directory.Delete(dir);
        }
        catch (IOException) { /* not important */ }

        return Task.CompletedTask;
    }

    public string? GetPublicUrl(string? urlOrPath)
    {
        if (string.IsNullOrWhiteSpace(urlOrPath)) return null;
        if (urlOrPath.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            urlOrPath.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            return urlOrPath; // demo images are absolute external URLs

        var path = urlOrPath.StartsWith('/') ? urlOrPath : "/" + urlOrPath;

        if (!string.IsNullOrWhiteSpace(_options.PublicBaseUrl))
            return _options.PublicBaseUrl.TrimEnd('/') + path;

        // Relative on purpose: no host name is baked into the URL, so it works on every domain the site is served from.
        return path;
    }

    /// <summary>Maps an object key to a disk path and makes sure it cannot escape the upload root (path traversal).</summary>
    private string ResolvePath(string objectKey)
    {
        var full = Path.GetFullPath(Path.Combine(_root, objectKey.Replace('/', Path.DirectorySeparatorChar)));
        if (!full.StartsWith(_root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Path escapes the upload root.");
        return full;
    }

    private static void TryDelete(string path)
    {
        try { if (File.Exists(path)) File.Delete(path); }
        catch (IOException) { /* best effort */ }
        catch (UnauthorizedAccessException) { /* best effort */ }
    }
}
