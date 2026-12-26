using ArsaDuragi.Application.Exceptions;
using SkiaSharp;

namespace ArsaDuragi.Infrastructure.FileStorage;

public sealed record OptimizedImage(byte[] Full, byte[] Thumbnail);

/// <summary>
/// Turns an uploaded photo (already checked by ImageUpload) into two WebP files: a large one for the gallery and
/// a small one for listing cards. A 5 MB phone photo becomes roughly 200-400 KB + 40-80 KB.
/// Re-encoding also drops everything that is not the picture: EXIF data (which can contain the GPS position of
/// the phone), embedded scripts or other payloads hidden in the file.
/// Uses SkiaSharp (MIT licence, maintained by Microsoft). Only JPEG, PNG and WebP are decoded.
/// </summary>
public static class ImageOptimizer
{
    public const int FullMaxSize = 1920;
    public const int ThumbnailMaxSize = 720;

    /// <summary>Refuses "decompression bombs": a small file that claims an enormous picture.</summary>
    private const long MaxPixels = 100_000_000;

    private const string Invalid = "The image could not be read. Please upload a valid JPEG, PNG or WebP photo.";

    /// <summary>Good quality for shrinking photos (Mitchell cubic filter).</summary>
    private static readonly SKSamplingOptions Sampling = new(SKCubicResampler.Mitchell);

    public static Task<OptimizedImage> OptimizeAsync(byte[] validatedBytes, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        return Task.FromResult(Optimize(validatedBytes));
    }

    private static OptimizedImage Optimize(byte[] bytes)
    {
        using var data = SKData.CreateCopy(bytes);
        using var codec = SKCodec.Create(data) ?? throw new BadRequestException(Invalid);

        if (codec.EncodedFormat is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp))
            throw new BadRequestException(Invalid);

        var info = codec.Info;
        if (info.Width <= 0 || info.Height <= 0) throw new BadRequestException(Invalid);
        if ((long)info.Width * info.Height > MaxPixels)
            throw new BadRequestException("The image has too many pixels.");

        // Animations: only the first frame is decoded. Colours are converted to sRGB.
        using var decoded = Decode(codec);
        // Phone photos are often stored sideways + an EXIF "rotate" flag: turn the pixels, the flag is dropped.
        using var upright = ApplyOrigin(decoded, codec.EncodedOrigin);

        var full = Encode(upright, FullMaxSize, quality: 80);
        var thumbnail = Encode(upright, ThumbnailMaxSize, quality: 75);
        return new OptimizedImage(full, thumbnail);
    }

    /// <summary>
    /// For a big photo the decoder shrinks while reading (JPEG: 1/8 steps), so a 48-megapixel photo never sits in
    /// memory at full size (the API runs on a small server). The decoded picture is never smaller than needed.
    /// </summary>
    private static SKBitmap Decode(SKCodec codec)
    {
        var info = codec.Info;
        var size = new SKSizeI(info.Width, info.Height);
        var longest = Math.Max(info.Width, info.Height);
        for (var scale = (float)FullMaxSize / longest; scale < 1f; scale *= 1.25f)
        {
            var candidate = codec.GetScaledDimensions(scale);
            if (Math.Max(candidate.Width, candidate.Height) >= FullMaxSize)
            {
                size = candidate;
                break;
            }
        }

        return TryDecode(codec, size)
               ?? (size.Width != info.Width ? TryDecode(codec, new SKSizeI(info.Width, info.Height)) : null)
               ?? throw new BadRequestException(Invalid);
    }

    private static SKBitmap? TryDecode(SKCodec codec, SKSizeI size)
    {
        var target = new SKImageInfo(size.Width, size.Height, SKColorType.Rgba8888, SKAlphaType.Premul, SKColorSpace.CreateSrgb());
        var bitmap = new SKBitmap(target);
        // Only a complete decode is accepted: truncated or damaged files are refused.
        if (codec.GetPixels(target, bitmap.GetPixels()) == SKCodecResult.Success) return bitmap;
        bitmap.Dispose();
        return null;
    }

    /// <summary>Applies the EXIF orientation to the pixels (the result needs no orientation flag).</summary>
    private static SKBitmap ApplyOrigin(SKBitmap source, SKEncodedOrigin origin)
    {
        float w = source.Width, h = source.Height;
        // x' = ScaleX*x + SkewX*y + TransX,  y' = SkewY*x + ScaleY*y + TransY
        SKMatrix matrix;
        switch (origin)
        {
            case SKEncodedOrigin.TopRight: matrix = new SKMatrix(-1, 0, w, 0, 1, 0, 0, 0, 1); break;     // mirror
            case SKEncodedOrigin.BottomRight: matrix = new SKMatrix(-1, 0, w, 0, -1, h, 0, 0, 1); break; // 180
            case SKEncodedOrigin.BottomLeft: matrix = new SKMatrix(1, 0, 0, 0, -1, h, 0, 0, 1); break;   // flip
            case SKEncodedOrigin.LeftTop: matrix = new SKMatrix(0, 1, 0, 1, 0, 0, 0, 0, 1); break;       // transpose
            case SKEncodedOrigin.RightTop: matrix = new SKMatrix(0, -1, h, 1, 0, 0, 0, 0, 1); break;     // 90 clockwise
            case SKEncodedOrigin.RightBottom: matrix = new SKMatrix(0, -1, h, -1, 0, w, 0, 0, 1); break; // transverse
            case SKEncodedOrigin.LeftBottom: matrix = new SKMatrix(0, 1, 0, -1, 0, w, 0, 0, 1); break;   // 90 anticlockwise
            default: return source.Copy() ?? throw new BadRequestException(Invalid);                     // already upright
        }

        var swap = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop
            or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var info = source.Info.WithSize(swap ? source.Height : source.Width, swap ? source.Width : source.Height);

        var result = new SKBitmap(info);
        using var canvas = new SKCanvas(result);
        canvas.Clear(SKColors.Transparent);
        canvas.SetMatrix(matrix);
        using var image = SKImage.FromBitmap(source);
        // Quarter turns and mirrors only: every pixel lands exactly on a pixel, nearest sampling loses nothing.
        canvas.DrawImage(image, 0, 0, new SKSamplingOptions(SKFilterMode.Nearest));
        canvas.Flush();
        return result;
    }

    private static byte[] Encode(SKBitmap source, int maxSize, int quality)
    {
        // Never enlarge a small photo, only shrink a big one (aspect ratio kept).
        var scale = Math.Min((double)maxSize / source.Width, (double)maxSize / source.Height);
        SKBitmap? resized = null;
        if (scale < 1)
        {
            var width = Math.Max(1, (int)Math.Round(source.Width * scale));
            var height = Math.Max(1, (int)Math.Round(source.Height * scale));
            resized = source.Resize(source.Info.WithSize(width, height), Sampling)
                      ?? throw new BadRequestException(Invalid);
        }

        try
        {
            using var image = SKImage.FromBitmap(resized ?? source);
            using var webp = image.Encode(SKEncodedImageFormat.Webp, quality) ?? throw new BadRequestException(Invalid);
            return webp.ToArray();
        }
        finally
        {
            resized?.Dispose();
        }
    }
}
