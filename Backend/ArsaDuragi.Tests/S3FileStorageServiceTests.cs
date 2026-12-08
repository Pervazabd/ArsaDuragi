using Amazon.S3;
using Amazon.S3.Model;
using ArsaDuragi.Application.Exceptions;
using ArsaDuragi.Infrastructure.FileStorage;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace ArsaDuragi.Tests;

public class S3FileStorageServiceTests
{
    private static readonly byte[] Png = TestImages.Png();

    private static readonly S3StorageOptions Options = new()
    {
        ServiceUrl = "https://account.r2.cloudflarestorage.com",
        BucketName = "photos",
        AccessKeyId = "test-key",
        SecretAccessKey = "test-secret",
        PublicBaseUrl = "https://pub-test.r2.dev/"
    };

    private readonly Mock<IAmazonS3> _s3 = new();

    private S3FileStorageService Service() => new(Options, _s3.Object, NullLogger<S3FileStorageService>.Instance);

    [Fact]
    public async Task Saves_a_real_image_as_webp_in_two_sizes_and_returns_the_large_one()
    {
        var sent = new List<PutObjectRequest>();
        _s3.Setup(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<PutObjectRequest, CancellationToken>((request, _) => sent.Add(request))
            .ReturnsAsync(new PutObjectResponse());

        var result = await Service().SaveImageAsync(new MemoryStream(Png), "Holiday Photo.png", "properties/7");

        Assert.Equal(2, sent.Count);
        Assert.All(sent, request =>
        {
            Assert.Equal("photos", request.BucketName);
            Assert.Equal("image/webp", request.ContentType);
        });
        Assert.Matches(@"^properties/7/[a-f0-9]{32}-full\.webp$", sent[0].Key);
        Assert.Equal(sent[0].Key.Replace("-full.webp", "-thumb.webp"), sent[1].Key);
        Assert.Equal(sent[0].Key, result.ObjectKey);
        Assert.Equal($"https://pub-test.r2.dev/{sent[0].Key}", result.Url);
    }

    [Fact]
    public async Task Rejects_a_fake_image_without_touching_the_bucket()
    {
        await Assert.ThrowsAsync<BadRequestException>(() =>
            Service().SaveImageAsync(new MemoryStream("<script>"u8.ToArray()), "evil.png", "properties/7"));
        _s3.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task Delete_ignores_tampered_keys()
    {
        await Service().DeleteAsync("../../etc/passwd");
        await Service().DeleteAsync("properties/7/" + new string('a', 32) + ".png");

        _s3.Verify(s => s.DeleteObjectAsync("photos", "properties/7/" + new string('a', 32) + ".png", It.IsAny<CancellationToken>()), Times.Once);
        _s3.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task Deleting_an_optimized_photo_also_deletes_its_thumbnail()
    {
        var key = "properties/7/" + new string('b', 32) + "-full.webp";
        await Service().DeleteAsync(key);

        _s3.Verify(s => s.DeleteObjectAsync("photos", key, It.IsAny<CancellationToken>()), Times.Once);
        _s3.Verify(s => s.DeleteObjectAsync("photos", key.Replace("-full.webp", "-thumb.webp"), It.IsAny<CancellationToken>()), Times.Once);
        _s3.VerifyNoOtherCalls();
    }

    [Fact]
    public void Incomplete_settings_fail_at_startup()
        => Assert.Throws<InvalidOperationException>(() =>
            new S3FileStorageService(new S3StorageOptions { BucketName = "photos" }, _s3.Object, NullLogger<S3FileStorageService>.Instance));
}
