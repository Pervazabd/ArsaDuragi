using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Interfaces.Repositories;
using ArsaDuragi.Domain.Entities;
using ArsaDuragi.Persistence.Context;
using Microsoft.EntityFrameworkCore;

namespace ArsaDuragi.Persistence.Repositories;

public class ContactMessageRepository : IContactMessageRepository
{
    private readonly AppDbContext _db;

    public ContactMessageRepository(AppDbContext db) => _db = db;

    public async Task AddAsync(ContactMessage message, CancellationToken ct = default)
        => await _db.ContactMessages.AddAsync(message, ct);

    public Task<ContactMessage?> GetByIdAsync(int id, CancellationToken ct = default)
        => _db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id, ct);

    public void Remove(ContactMessage message) => _db.ContactMessages.Remove(message);

    public async Task<PagedResult<ContactMessage>> GetPagedAsync(bool unreadOnly, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Clamp(page, 1, 100_000); // upper bound: (page - 1) * pageSize must not overflow
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.ContactMessages.AsNoTracking();
        if (unreadOnly) query = query.Where(m => !m.IsRead);

        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        return new PagedResult<ContactMessage> { Items = items, Page = page, PageSize = pageSize, TotalCount = total };
    }

    public Task<int> CountUnreadAsync(CancellationToken ct = default) => _db.ContactMessages.CountAsync(m => !m.IsRead, ct);
}
