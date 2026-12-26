using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Exceptions;

namespace ArsaDuragi.Infrastructure.FileStorage;

/// <summary>
/// The upload checks shared by every storage: allowed extension, real file signature (not the name),
/// extension matching the content, and the size limit enforced while reading.
/// </summary>
public static class ImageUpload
{
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp" };

    public static async Task<(byte[] Bytes, string Extension)> ReadValidatedAsync(Stream content, string? fileName, CancellationToken ct)
    {
        var claimedExtension = Path.GetExtension(fileName ?? string.Empty).ToLowerInvariant();
        if (!AllowedExtensions.Contains(claimedExtension))
            throw new BadRequestException("Only JPEG, PNG and WebP images are allowed.");

        using var buffer = new MemoryStream();
        var chunk = new byte[81920];
        int read;
        while ((read = await content.ReadAsync(chunk.AsMemory(), ct)) > 0)
        {
            if (buffer.Length + read > UploadLimits.MaxFileSizeBytes)
                throw new BadRequestException($"Image is too large. Maximum size is {UploadLimits.MaxFileSizeBytes / (1024 * 1024)} MB.");
            buffer.Write(chunk, 0, read);
        }

        var bytes = buffer.ToArray();
        if (bytes.Length == 0)
            throw new BadRequestException("The uploaded file is empty.");

        var header = bytes.AsSpan(0, Math.Min(ImageFileValidator.HeaderLength, bytes.Length));
        if (!ImageFileValidator.TryGetExtension(header, out var detectedExtension))
            throw new BadRequestException("The file is not a valid JPEG, PNG or WebP image.");
        if (ImageFileValidator.NormalizeExtension(claimedExtension) != detectedExtension)
            throw new BadRequestException("The file content does not match its extension.");

        return (bytes, detectedExtension);
    }

    /// <summary>All upload checks, then the two optimized WebP copies (see ImageOptimizer).</summary>
    public static async Task<OptimizedImage> ReadOptimizedAsync(Stream content, string? fileName, CancellationToken ct)
    {
        var (bytes, _) = await ReadValidatedAsync(content, fileName, ct);
        return await ImageOptimizer.OptimizeAsync(bytes, ct);
    }

    public static string ContentType(string extension) => extension switch
    {
        ".png" => "image/png",
        ".webp" => "image/webp",
        _ => "image/jpeg"
    };
}
