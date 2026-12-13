using SkiaSharp;

namespace ArsaDuragi.Tests;

/// <summary>Small but real photos: uploads are decoded and re-encoded, so header-only fakes are not enough.</summary>
public static class TestImages
{
    public static byte[] Jpeg(int width = 64, int height = 48) => Encode(width, height, SKEncodedImageFormat.Jpeg);
    public static byte[] Png(int width = 64, int height = 48) => Encode(width, height, SKEncodedImageFormat.Png);
    public static byte[] Webp(int width = 64, int height = 48) => Encode(width, height, SKEncodedImageFormat.Webp);

    public static (int Width, int Height) SizeOf(byte[] bytes)
    {
        using var data = SKData.CreateCopy(bytes);
        using var codec = SKCodec.Create(data) ?? throw new InvalidOperationException("Not an image.");
        return (codec.Info.Width, codec.Info.Height);
    }

    /// <summary>
    /// The JPEG with an EXIF block holding an orientation flag (1-8), as a phone writes it.
    /// Inserted right after the JPEG start marker.
    /// </summary>
    public static byte[] WithExifOrientation(byte[] jpeg, ushort orientation)
    {
        var exif = new List<byte>();
        exif.AddRange("Exif\0\0"u8.ToArray());
        exif.AddRange(new byte[] { (byte)'M', (byte)'M', 0, 42, 0, 0, 0, 8 }); // big-endian TIFF header, IFD at 8
        exif.AddRange(new byte[] { 0, 1 });                                        // one entry
        exif.AddRange(new byte[] { 0x01, 0x12, 0, 3, 0, 0, 0, 1 });                // Orientation, SHORT, count 1
        exif.AddRange(new byte[] { (byte)(orientation >> 8), (byte)orientation, 0, 0 });
        exif.AddRange(new byte[] { 0, 0, 0, 0 });                                  // no next IFD

        var length = exif.Count + 2;
        var segment = new List<byte> { 0xFF, 0xE1, (byte)(length >> 8), (byte)length };
        segment.AddRange(exif);

        var result = new List<byte>(jpeg.Length + segment.Count);
        result.AddRange(jpeg.Take(2)); // FF D8
        result.AddRange(segment);
        result.AddRange(jpeg.Skip(2));
        return result.ToArray();
    }

    private static byte[] Encode(int width, int height, SKEncodedImageFormat format)
    {
        using var bitmap = new SKBitmap(width, height);
        bitmap.Erase(new SKColor(120, 140, 90));
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(format, 90) ?? throw new InvalidOperationException($"Cannot encode {format}.");
        return data.ToArray();
    }
}
