using ArsaDuragi.Application.Exceptions;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;

namespace ArsaDuragi.Infrastructure.FileStorage;

public sealed record OptimizedImage(byte[] Full, byte[] Thumbnail);

/// <summary>
/// Turns an uploaded photo (already checked by ImageUpload) into two WebP files: a large one for the gallery and
/// a small one for listing cards. A 5 MB phone photo becomes roughly 200-400 KB + 40-80 KB.
/// Re-encoding also drops everything that is not the picture: EXIF data (which can contain the GPS position of
/// the phone), embedded scripts or other payloads hidden in the file.
/// </summary>
public static class ImageOptimizer
{
    public const int FullMaxSize = 1920;
    public const int ThumbnailMaxSize = 720;

    /// <summary>Refuses "decompression bombs": a small file that claims an enormous picture.</summary>
    private const long MaxPixels = 100_000_000;

    public static async Task<OptimizedImage> OptimizeAsync(byte[] validatedBytes, CancellationToken ct)
    {
        const string invalid = "The image could not be read. Please upload a valid JPEG, PNG or WebP photo.";

        try
        {
            ImageInfo info;
            using (var probe = new MemoryStream(validatedBytes, writable: false))
                info = await Image.IdentifyAsync(probe, ct);

            if ((long)info.Width * info.Height > MaxPixels)
                throw new BadRequestException("The image has too many pixels.");

            // For a big photo, TargetSize lets the decoder shrink while reading, so a 48-megapixel photo never sits
            // in memory at full size (the API runs on a small server). Small photos are read as they are.
            var decoder = info.Width > FullMaxSize || info.Height > FullMaxSize
                ? new DecoderOptions { TargetSize = new Size(FullMaxSize, FullMaxSize) }
                : new DecoderOptions();
            using var source = new MemoryStream(validatedBytes, writable: false);
            using var image = await Image.LoadAsync(decoder, source, ct);

            while (image.Frames.Count > 1) image.Frames.RemoveFrame(1); // animations: keep the first frame
            image.Mutate(x => x.AutoOrient()); // phone photos are often stored sideways + an EXIF "rotate" flag
            image.Metadata.ExifProfile = null;
            image.Metadata.XmpProfile = null;
            image.Metadata.IptcProfile = null;
            image.Frames.RootFrame.Metadata.ExifProfile = null;
            image.Frames.RootFrame.Metadata.XmpProfile = null;

            var full = await EncodeAsync(image, FullMaxSize, quality: 80, ct);
            var thumbnail = await EncodeAsync(image, ThumbnailMaxSize, quality: 75, ct);
            return new OptimizedImage(full, thumbnail);
        }
        catch (ImageFormatException)
        {
            throw new BadRequestException(invalid);
        }
        catch (NotSupportedException)
        {
            throw new BadRequestException(invalid);
        }
    }

    private static async Task<byte[]> EncodeAsync(Image image, int maxSize, int quality, CancellationToken ct)
    {
        // Never enlarge a small photo, only shrink a big one (aspect ratio kept).
        var needsResize = image.Width > maxSize || image.Height > maxSize;
        using var copy = image.Clone(x =>
        {
            if (needsResize) x.Resize(new ResizeOptions { Mode = ResizeMode.Max, Size = new Size(maxSize, maxSize) });
        });

        using var output = new MemoryStream();
        await copy.SaveAsWebpAsync(output, new WebpEncoder { Quality = quality, FileFormat = WebpFileFormatType.Lossy }, ct);
        return output.ToArray();
    }
}
