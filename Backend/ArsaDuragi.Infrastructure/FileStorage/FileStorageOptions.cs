namespace ArsaDuragi.Infrastructure.FileStorage;

public sealed class FileStorageOptions
{
    public const string SectionName = "FileStorage";

    /// <summary>
    /// Folder for uploaded images: relative to the content root, or absolute. In production keep it outside the
    /// deployed app (e.g. /home/data/uploads on Azure App Service), so a new deploy never deletes the photos.
    /// </summary>
    public string RootPath { get; set; } = "wwwroot/uploads";

    /// <summary>URL prefix under which the files are served.</summary>
    public string RequestPath { get; set; } = "/uploads";

    /// <summary>
    /// Optional, e.g. https://cdn.arsaduragi.az. When empty, image URLs are relative (/uploads/...), so the same
    /// URL works on azurewebsites.net, on the site's own domain and behind any proxy.
    /// </summary>
    public string? PublicBaseUrl { get; set; }

    /// <summary>The absolute upload folder: RootPath as is when it is absolute, otherwise under the content root.</summary>
    public string ResolveRoot(string contentRootPath) => Path.GetFullPath(Path.Combine(contentRootPath, RootPath));
}
