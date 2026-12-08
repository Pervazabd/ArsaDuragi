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
    private static readonly byte[] Png = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 1, 2, 3 };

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
    public async Task Saves_a_real_image_under_a_generated_name_and_returns_its_public_url()
    {
        PutObjectRequest? sent = null;
        _s3.Setup(s => s.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<PutObjectRequest, CancellationToken>((request, _) => sent = request)
            .ReturnsAsync(new PutObjectResponse());

        var result = await Service().SaveImageAsync(new MemoryStream(Png), "Holiday Photo.png", "properties/7");

        Assert.NotNull(sent);
        Assert.Equal("photos", sent!.BucketName);
        Assert.Equal("image/png", sent.ContentType);
        Assert.Matches(@"^properties/7/[a-f0-9]{32}\.png$", sent.Key);
        Assert.Equal(sent.Key, result.ObjectKey);
        Assert.Equal($"https://pub-test.r2.dev/{sent.Key}", result.Url);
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
    public void Incomplete_settings_fail_at_startup()
        => Assert.Throws<InvalidOperationException>(() =>
            new S3FileStorageService(new S3StorageOptions { BucketName = "photos" }, _s3.Object, NullLogger<S3FileStorageService>.Instance));
}
