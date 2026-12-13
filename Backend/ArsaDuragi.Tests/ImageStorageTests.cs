using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Exceptions;
using ArsaDuragi.Infrastructure.FileStorage;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;

namespace ArsaDuragi.Tests;

public class ImageStorageTests : IDisposable
{
    private readonly string _root = Path.Combine(Path.GetTempPath(), "arsa-tests-" + Guid.NewGuid().ToString("N"));
    private readonly LocalFileStorageService _storage;

    private static readonly byte[] Jpeg = TestImages.Jpeg();
    private static readonly byte[] Png = TestImages.Png();
    private static readonly byte[] Webp = TestImages.Webp();

    private string DiskPath(string objectKey) => Path.Combine(_root, "wwwroot", "uploads", objectKey.Replace('/', Path.DirectorySeparatorChar));

    public ImageStorageTests()
    {
        Directory.CreateDirectory(_root);
        var env = new Mock<IHostEnvironment>();
        env.SetupGet(e => e.ContentRootPath).Returns(_root);
        _storage = new LocalFileStorageService(Options.Create(new FileStorageOptions()), env.Object);
    }

    [Fact]
    public async Task Valid_jpeg_png_and_webp_are_stored_as_webp_in_two_sizes_under_a_generated_name()
    {
        foreach (var (name, bytes) in new[] { ("photo.jpg", Jpeg), ("photo.png", Png), ("photo.webp", Webp) })
        {
            var result = await _storage.SaveImageAsync(new MemoryStream(bytes), name, "properties/7");

            Assert.Matches(@"^properties/7/[a-f0-9]{32}-full\.webp$", result.ObjectKey);
            Assert.DoesNotContain("photo", result.ObjectKey); // the client's file name is never used
            Assert.StartsWith("/uploads/properties/7/", result.Url);
            Assert.True(File.Exists(DiskPath(result.ObjectKey)));
            Assert.True(File.Exists(DiskPath(ImageVariants.ThumbnailOf(result.ObjectKey)!)));
        }
    }

    [Fact]
    public async Task Big_photos_are_shrunk_and_small_ones_are_not_enlarged()
    {
        var big = await _storage.SaveImageAsync(new MemoryStream(TestImages.Jpeg(3000, 1500)), "big.jpg", "properties/7");
        Assert.Equal((1920, 960), TestImages.SizeOf(await File.ReadAllBytesAsync(DiskPath(big.ObjectKey))));
        Assert.Equal((720, 360), TestImages.SizeOf(await File.ReadAllBytesAsync(DiskPath(ImageVariants.ThumbnailOf(big.ObjectKey)!))));

        var small = await _storage.SaveImageAsync(new MemoryStream(TestImages.Png(300, 200)), "small.png", "properties/7");
        Assert.Equal((300, 200), TestImages.SizeOf(await File.ReadAllBytesAsync(DiskPath(small.ObjectKey))));
    }

    [Theory]
    [InlineData((ushort)6)] // phone held upright: stored sideways, "rotate 90 clockwise"
    [InlineData((ushort)8)] // "rotate 90 anticlockwise"
    [InlineData((ushort)5)] // transpose
    public async Task Exif_rotation_is_applied_to_the_pixels_and_exif_is_removed(ushort orientation)
    {
        var sideways = TestImages.WithExifOrientation(TestImages.Jpeg(80, 40), orientation);
        Assert.Equal((80, 40), TestImages.SizeOf(TestImages.Jpeg(80, 40)));

        var saved = await _storage.SaveImageAsync(new MemoryStream(sideways), "phone.jpg", "properties/7");
        var stored = await File.ReadAllBytesAsync(DiskPath(saved.ObjectKey));

        Assert.Equal((40, 80), TestImages.SizeOf(stored)); // now upright
        Assert.Equal(-1, stored.AsSpan().IndexOf("Exif"u8)); // no EXIF block survives re-encoding
    }

    [Fact]
    public async Task Exif_without_rotation_keeps_the_size()
    {
        var plain = TestImages.WithExifOrientation(TestImages.Jpeg(80, 40), 1);

        var saved = await _storage.SaveImageAsync(new MemoryStream(plain), "plain.jpg", "properties/7");

        Assert.Equal((80, 40), TestImages.SizeOf(await File.ReadAllBytesAsync(DiskPath(saved.ObjectKey))));
    }

    [Fact]
    public async Task A_truncated_photo_is_rejected()
    {
        var jpeg = TestImages.Jpeg(400, 300);
        var truncated = jpeg.Take(jpeg.Length / 2).ToArray();

        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(truncated), "half.jpg", "properties/7"));
    }

    [Fact]
    public async Task A_file_with_an_image_header_but_broken_content_is_rejected()
    {
        var broken = new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10, (byte)'J', (byte)'F', (byte)'I', (byte)'F', 0, 1, 2, 3, 4, 5 };

        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(broken), "x.jpg", "properties/7"));
    }

    [Fact]
    public async Task Executable_renamed_to_jpg_is_rejected_by_signature()
    {
        var exe = new byte[] { (byte)'M', (byte)'Z', 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0 };

        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(exe), "evil.jpg", "properties/7"));
    }

    [Fact]
    public async Task Script_with_image_extension_is_rejected()
    {
        var html = System.Text.Encoding.UTF8.GetBytes("<script>alert(1)</script>");

        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(html), "x.png", "properties/7"));
    }

    [Theory]
    [InlineData("shell.php")]
    [InlineData("doc.pdf")]
    [InlineData("noextension")]
    [InlineData("image.gif")]
    public async Task Disallowed_extensions_are_rejected(string name)
    {
        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(Jpeg), name, "properties/7"));
    }

    [Fact]
    public async Task Extension_must_match_real_content()
    {
        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(Png), "image.jpg", "properties/7"));
    }

    [Fact]
    public async Task Empty_file_is_rejected()
    {
        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(), "a.jpg", "properties/7"));
    }

    [Fact]
    public async Task Oversized_file_is_rejected_and_nothing_is_left_on_disk()
    {
        var big = new byte[UploadLimits.MaxFileSizeBytes + 1024];
        Array.Copy(Jpeg, big, Jpeg.Length);

        await Assert.ThrowsAsync<BadRequestException>(() => _storage.SaveImageAsync(new MemoryStream(big), "big.jpg", "properties/7"));

        var folder = Path.Combine(_root, "wwwroot", "uploads", "properties", "7");
        Assert.True(!Directory.Exists(folder) || !Directory.EnumerateFiles(folder).Any());
    }

    [Fact]
    public async Task Path_traversal_folder_is_refused()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => _storage.SaveImageAsync(new MemoryStream(Jpeg), "a.jpg", "../../etc"));
    }

    [Fact]
    public async Task Delete_removes_file_and_ignores_tampered_keys()
    {
        var saved = await _storage.SaveImageAsync(new MemoryStream(Jpeg), "a.jpg", "properties/9");
        var path = DiskPath(saved.ObjectKey);
        var thumbnail = DiskPath(ImageVariants.ThumbnailOf(saved.ObjectKey)!);
        Assert.True(File.Exists(path));

        await _storage.DeleteAsync(saved.ObjectKey);
        Assert.False(File.Exists(path));
        Assert.False(File.Exists(thumbnail));

        await _storage.DeleteAsync("../../../../etc/passwd"); // must not throw and must not touch anything outside the root
        await _storage.DeleteAsync(null);
    }

    [Theory]
    [InlineData("https://images.unsplash.com/x.jpg", "https://images.unsplash.com/x.jpg")]
    [InlineData("/uploads/properties/1/a.jpg", "/uploads/properties/1/a.jpg")]
    public void Public_url_keeps_absolute_urls_and_relative_paths_without_request(string input, string expected)
    {
        Assert.Equal(expected, _storage.GetPublicUrl(input));
    }

    [Fact]
    public async Task Absolute_root_path_outside_the_app_is_used_as_is()
    {
        var outside = Path.Combine(_root, "persistent", "uploads");
        var env = new Mock<IHostEnvironment>();
        env.SetupGet(e => e.ContentRootPath).Returns(Path.Combine(_root, "app"));
        var storage = new LocalFileStorageService(Options.Create(new FileStorageOptions { RootPath = outside }), env.Object);

        var saved = await storage.SaveImageAsync(new MemoryStream(Jpeg), "a.jpg", "properties/3");

        Assert.True(File.Exists(Path.Combine(outside, saved.ObjectKey.Replace('/', Path.DirectorySeparatorChar))));
        Assert.False(Directory.Exists(Path.Combine(_root, "app")));
        Assert.StartsWith("/uploads/properties/3/", saved.Url);
    }

    [Fact]
    public void Public_url_uses_the_configured_base_url_when_set()
    {
        var env = new Mock<IHostEnvironment>();
        env.SetupGet(e => e.ContentRootPath).Returns(_root);
        var storage = new LocalFileStorageService(
            Options.Create(new FileStorageOptions { PublicBaseUrl = "https://cdn.example.test/" }), env.Object);

        Assert.Equal("https://cdn.example.test/uploads/properties/1/a.webp", storage.GetPublicUrl("/uploads/properties/1/a.webp"));
    }

    public void Dispose()
    {
        try { Directory.Delete(_root, true); } catch (IOException) { }
    }
}
