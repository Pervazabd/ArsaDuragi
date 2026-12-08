using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Contact;

namespace ArsaDuragi.Application.Interfaces.Services;

public interface IContactService
{
    Task SubmitAsync(ContactMessageCreateDto dto, CancellationToken ct = default);

    // Admin only
    Task<PagedResult<ContactMessageDto>> GetAsync(ContactMessageFilterDto filter, CancellationToken ct = default);
    Task<int> CountUnreadAsync(CancellationToken ct = default);
    Task<ContactMessageDto> SetReadAsync(int id, bool isRead, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
}
