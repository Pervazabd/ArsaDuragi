using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Auth;
using ArsaDuragi.Application.DTOs.Favorite;
using ArsaDuragi.Application.DTOs.Location;
using ArsaDuragi.Application.DTOs.PropertyAd;
using ArsaDuragi.Application.DTOs.PropertyImage;
using ArsaDuragi.Domain.Entities;
using ArsaDuragi.Domain.Enums;

namespace ArsaDuragi.Application.Mappings;

/// <summary>
/// Entity -> DTO mappings (read side only), written by hand. Writing (DTO -> entity) is done in the services,
/// which keeps over-posting impossible: only fields copied explicitly can change.
/// </summary>
public static class EntityMappings
{
    public static PropertyImageDto ToDto(this PropertyImage image) => new()
    {
        Id = image.Id,
        Url = image.ImageUrl,
        IsMain = image.IsMain,
        SortOrder = image.SortOrder,
        CreatedAt = image.CreatedAt
    };

    public static PropertyAdListDto ToListDto(this PropertyAd ad) => Fill(new PropertyAdListDto(), ad);

    public static PropertyAdGetDto ToDetailsDto(this PropertyAd ad)
    {
        var dto = Fill(new PropertyAdGetDto(), ad);
        dto.Description = ad.Description;
        dto.Terrain = PropertyLabels.Terrain(ad.Terrain);
        dto.TerrainCode = ad.Terrain.ToString();
        dto.RoadAccess = PropertyLabels.RoadAccess(ad.RoadAccess, ad.RoadDistanceMeters);
        dto.RoadAccessCode = ad.RoadAccess.ToString();
        dto.RoadDistanceMeters = ad.RoadDistanceMeters;
        dto.Latitude = ad.Latitude;
        dto.Longitude = ad.Longitude;
        dto.Utilities = PropertyLabels.UtilityLabels(ad.Utilities).ToList();
        dto.UtilityCodes = PropertyLabels.UtilityCodes(ad.Utilities).ToList();
        dto.Images = OrderedImages(ad).Select(i => i.ToDto()).ToList();
        dto.OwnerName = ad.User?.FullName ?? string.Empty;
        dto.OwnerPhone = ad.User?.PhoneNumber;
        dto.CreatedAt = ad.CreatedAt;
        dto.UpdatedAt = ad.UpdatedAt;
        return dto;
    }

    public static FavoriteDto ToDto(this Favorite favorite) => new()
    {
        Id = favorite.Id,
        PropertyAdId = favorite.PropertyAdId,
        CreatedAt = favorite.CreatedAt,
        Property = favorite.PropertyAd.ToListDto()
    };

    public static CityDto ToDto(this City city) => new() { Id = city.Id, Name = city.Name };

    public static DistrictDto ToDto(this District district) => new()
    {
        Id = district.Id,
        Name = district.Name,
        CityId = district.CityId,
        CityName = district.City?.Name ?? string.Empty
    };

    /// <summary>Roles are not on the entity; callers fill them in.</summary>
    public static UserDto ToDto(this User user) => new()
    {
        Id = user.Id,
        FullName = user.FullName,
        Email = user.Email ?? string.Empty,
        PhoneNumber = user.PhoneNumber,
        CreatedAt = user.CreatedAt,
        IsLockedOut = user.LockoutEnd.HasValue && user.LockoutEnd.Value > DateTimeOffset.UtcNow
    };

    private static T Fill<T>(T dto, PropertyAd ad) where T : PropertyAdListDto
    {
        dto.Id = ad.Id;
        dto.Slug = ad.Slug;
        dto.Title = ad.Title;
        dto.CityId = ad.CityId;
        dto.City = ad.City?.Name ?? string.Empty;
        dto.DistrictId = ad.DistrictId;
        dto.District = ad.District?.Name ?? string.Empty;
        dto.Address = ad.Address;
        dto.Type = PropertyLabels.Type(ad.PropertyType);
        dto.TypeCode = ad.PropertyType.ToString();
        dto.Zoning = PropertyLabels.Zoning(ad.Zoning);
        dto.ZoningCode = ad.Zoning.ToString();
        dto.Area = ad.Area;
        dto.Price = ad.Price;
        dto.PricePerSquareMeter = ad.Area > 0 ? Math.Round(ad.Price / ad.Area, 0) : 0m;
        dto.Featured = ad.IsFeatured;
        dto.ListedAt = ad.ListedAt;
        dto.Image = OrderedImages(ad).Select(i => i.ImageUrl).FirstOrDefault();
        dto.Verified = ad.Status == PropertyStatus.Active && !ad.IsDemo;
        dto.IsDemo = ad.IsDemo;
        dto.Status = ad.Status.ToString();
        dto.RejectionReason = ad.RejectionReason;
        return dto;
    }

    private static IEnumerable<PropertyImage> OrderedImages(PropertyAd ad)
        => ad.Images.OrderByDescending(i => i.IsMain).ThenBy(i => i.SortOrder).ThenBy(i => i.Id);
}
