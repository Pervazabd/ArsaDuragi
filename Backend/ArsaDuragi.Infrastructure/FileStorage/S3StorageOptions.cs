namespace ArsaDuragi.Infrastructure.FileStorage;

/// <summary>S3-compatible object storage (Cloudflare R2 in production). Used when FileStorage:Provider = S3.</summary>
public sealed class S3StorageOptions
{
    public const string SectionName = "FileStorage:S3";

    /// <summary>R2: https://&lt;account-id&gt;.r2.cloudflarestorage.com</summary>
    public string ServiceUrl { get; set; } = string.Empty;
    public string BucketName { get; set; } = string.Empty;
    public string AccessKeyId { get; set; } = string.Empty;
    public string SecretAccessKey { get; set; } = string.Empty;

    /// <summary>Public address of the bucket, e.g. https://pub-xxxx.r2.dev or https://img.arsaduragi.az</summary>
    public string PublicBaseUrl { get; set; } = string.Empty;

    public void EnsureValid()
    {
        if (string.IsNullOrWhiteSpace(ServiceUrl) || string.IsNullOrWhiteSpace(BucketName) ||
            string.IsNullOrWhiteSpace(AccessKeyId) || string.IsNullOrWhiteSpace(SecretAccessKey) ||
            string.IsNullOrWhiteSpace(PublicBaseUrl))
            throw new InvalidOperationException(
                "FileStorage:Provider is S3 but FileStorage:S3 (ServiceUrl, BucketName, AccessKeyId, SecretAccessKey, PublicBaseUrl) is incomplete.");
    }
}
