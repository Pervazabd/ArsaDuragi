using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Favorite;
using ArsaDuragi.Application.DTOs.PropertyAd;
using ArsaDuragi.Application.DTOs.PropertyImage;
using ArsaDuragi.Application.Interfaces.Storage;
using ArsaDuragi.Domain.Entities;
using ArsaDuragi.Application.Mappings;

namespace ArsaDuragi.Application.Services;

/// <summary>
/// EntityMappings does the structural mapping; this small wrapper then converts stored relative image paths
/// into URLs the browser can load (needs IFileStorageService). Cards get the small copy of the main photo,
/// the gallery gets both sizes (see ImageVariants).
/// </summary>
public sealed class PropertyDtoMapper
{
    private readonly IFileStorageService _storage;

    public PropertyDtoMapper(IFileStorageService storage) => _storage = storage;

    public PropertyAdListDto ToList(PropertyAd property)
    {
        var dto = property.ToListDto();
        dto.Image = _storage.GetPublicUrl(ImageVariants.SmallestOf(dto.Image));
        return dto;
    }

    public PropertyAdGetDto ToDetails(PropertyAd property)
    {
        var dto = property.ToDetailsDto();
        dto.Image = _storage.GetPublicUrl(ImageVariants.SmallestOf(dto.Image));
        foreach (var image in dto.Images) Resolve(image);
        return dto;
    }

    public PropertyImageDto ToImage(PropertyImage image)
    {
        var dto = image.ToDto();
        Resolve(dto);
        return dto;
    }

    private void Resolve(PropertyImageDto image)
    {
        var stored = image.Url;
        image.Url = _storage.GetPublicUrl(stored) ?? string.Empty;
        image.ThumbnailUrl = _storage.GetPublicUrl(ImageVariants.SmallestOf(stored)) ?? image.Url;
    }

    public FavoriteDto ToFavorite(Favorite favorite)
    {
        var dto = favorite.ToDto();
        dto.Property.Image = _storage.GetPublicUrl(ImageVariants.SmallestOf(dto.Property.Image));
        return dto;
    }
}
