using System.Text.RegularExpressions;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Interfaces.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ArsaDuragi.Infrastructure.FileStorage;

/// <summary>
/// Stores listing photos in an S3-compatible bucket (Cloudflare R2). Hosting disks such as Render's are wiped
/// on every deploy/restart, a bucket is not. Same rules as the local storage: server-generated names,
/// type detected from the file signature, size limit.
/// </summary>
public sealed class S3FileStorageService : IFileStorageService, IDisposable
{
    private static readonly Regex SafeFolder = new("^[a-z0-9]+(/[a-z0-9_-]+)*$", RegexOptions.Compiled);
    private static readonly Regex SafeKey = new("^[a-z0-9]+(/[a-z0-9_-]+)*/[a-f0-9]{32}(-full|-thumb)?\\.(jpg|png|webp)$", RegexOptions.Compiled);

    private readonly S3StorageOptions _options;
    private readonly IAmazonS3 _s3;
    private readonly ILogger<S3FileStorageService> _logger;

    public S3FileStorageService(IOptions<S3StorageOptions> options, ILogger<S3FileStorageService> logger)
        : this(options.Value, CreateClient(options.Value), logger) { }

    public S3FileStorageService(S3StorageOptions options, IAmazonS3 s3, ILogger<S3FileStorageService> logger)
    {
        options.EnsureValid();
        _options = options;
        _s3 = s3;
        _logger = logger;
    }

    private static IAmazonS3 CreateClient(S3StorageOptions options)
    {
        options.EnsureValid();
        var config = new AmazonS3Config
        {
            ServiceURL = options.ServiceUrl,
            ForcePathStyle = true,
            AuthenticationRegion = "auto",
            // R2 does not support every checksum the newest AWS SDKs add by default.
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED
        };
        return new AmazonS3Client(new BasicAWSCredentials(options.AccessKeyId, options.SecretAccessKey), config);
    }

    public async Task<StoredFileResult> SaveImageAsync(Stream content, string originalFileName, string folder, CancellationToken ct = default)
    {
        var cleanFolder = folder.Trim('/').ToLowerInvariant();
        if (!SafeFolder.IsMatch(cleanFolder))
            throw new ArgumentException("Unsafe storage folder.", nameof(folder));

        var image = await ImageUpload.ReadOptimizedAsync(content, originalFileName, ct);
        var key = $"{cleanFolder}/{Guid.NewGuid():N}{ImageVariants.FullSuffix}";
        var thumbnailKey = ImageVariants.ThumbnailOf(key)!;

        await PutAsync(key, image.Full, ct);
        try
        {
            await PutAsync(thumbnailKey, image.Thumbnail, ct);
        }
        catch
        {
            await DeleteAsync(key, CancellationToken.None); // never keep half of an upload
            throw;
        }

        return new StoredFileResult(key, $"{_options.PublicBaseUrl.TrimEnd('/')}/{key}");
    }

    private async Task PutAsync(string key, byte[] bytes, CancellationToken ct)
    {
        using var body = new MemoryStream(bytes);
        await _s3.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _options.BucketName,
            Key = key,
            InputStream = body,
            ContentType = "image/webp",
            Headers = { CacheControl = "public, max-age=31536000, immutable" },
            DisablePayloadSigning = true,
            DisableDefaultChecksumValidation = true
        }, ct);
    }

    public async Task DeleteAsync(string? objectKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(objectKey) || !SafeKey.IsMatch(objectKey)) return; // a tampered key is ignored

        await DeleteOneAsync(objectKey, ct);
        if (ImageVariants.ThumbnailOf(objectKey) is { } thumbnailKey)
            await DeleteOneAsync(thumbnailKey, ct);
    }

    private async Task DeleteOneAsync(string objectKey, CancellationToken ct)
    {
        try
        {
            await _s3.DeleteObjectAsync(_options.BucketName, objectKey, ct);
        }
        catch (AmazonS3Exception ex)
        {
            _logger.LogWarning(ex, "Could not delete {Key} from the bucket", objectKey); // best effort, like the local disk
        }
    }

    /// <summary>Bucket URLs are stored absolute; older relative paths are left as they are.</summary>
    public string? GetPublicUrl(string? urlOrPath) => string.IsNullOrWhiteSpace(urlOrPath) ? null : urlOrPath;

    public void Dispose() => _s3.Dispose();
}
