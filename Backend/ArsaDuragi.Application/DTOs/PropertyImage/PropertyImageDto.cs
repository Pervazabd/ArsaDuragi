namespace ArsaDuragi.Application.DTOs.PropertyImage;

public class ReorderImagesDto
{
    public List<int> ImageIds { get; set; } = new();
}

public class PropertyImageDto
{
    public int Id { get; set; }
    public string Url { get; set; } = string.Empty;

    /// <summary>Small copy (about 720 px) for thumbnails; the same as Url for photos that have no small copy.</summary>
    public string ThumbnailUrl { get; set; } = string.Empty;
    public bool IsMain { get; set; }
    public int SortOrder { get; set; }
    public DateTime CreatedAt { get; set; }
}
