using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;

namespace ArsaDuragi.Tests;

/// <summary>Small but real photos: uploads are decoded and re-encoded, so header-only fakes are not enough.</summary>
public static class TestImages
{
    public static byte[] Jpeg(int width = 64, int height = 48) => Encode(width, height, (image, stream) => image.SaveAsJpeg(stream));
    public static byte[] Png(int width = 64, int height = 48) => Encode(width, height, (image, stream) => image.SaveAsPng(stream));
    public static byte[] Webp(int width = 64, int height = 48) => Encode(width, height, (image, stream) => image.SaveAsWebp(stream));

    public static (int Width, int Height) SizeOf(byte[] bytes)
    {
        var info = Image.Identify(bytes);
        return (info.Width, info.Height);
    }

    private static byte[] Encode(int width, int height, Action<Image, Stream> save)
    {
        using var image = new Image<Rgba32>(width, height, new Rgba32(120, 140, 90));
        using var output = new MemoryStream();
        save(image, output);
        return output.ToArray();
    }
}
