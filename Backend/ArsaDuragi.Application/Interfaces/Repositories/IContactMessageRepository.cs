using ArsaDuragi.Application.Common;
using ArsaDuragi.Domain.Entities;

namespace ArsaDuragi.Application.Interfaces.Repositories;

public interface IContactMessageRepository
{
    Task AddAsync(ContactMessage message, CancellationToken ct = default);
    Task<ContactMessage?> GetByIdAsync(int id, CancellationToken ct = default);
    void Remove(ContactMessage message);
    Task<PagedResult<ContactMessage>> GetPagedAsync(bool unreadOnly, int page, int pageSize, CancellationToken ct = default);
    Task<int> CountUnreadAsync(CancellationToken ct = default);
}
