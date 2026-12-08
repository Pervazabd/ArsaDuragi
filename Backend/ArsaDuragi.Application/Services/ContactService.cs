using System.Net;
using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Contact;
using ArsaDuragi.Application.Exceptions;
using ArsaDuragi.Application.Interfaces.Repositories;
using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Domain.Entities;
using Microsoft.Extensions.Options;

namespace ArsaDuragi.Application.Services;

public sealed class ContactOptions
{
    public const string SectionName = "Contact";

    /// <summary>Where a copy of every contact message is e-mailed. Empty: messages are only kept in the admin panel.</summary>
    public string? NotifyEmail { get; set; }
}

public sealed class ContactService : IContactService
{
    private readonly IContactMessageRepository _messages;
    private readonly IUnitOfWork _uow;
    private readonly ICurrentUserService _current;
    private readonly IEmailService _email;
    private readonly ContactOptions _options;

    public ContactService(IContactMessageRepository messages, IUnitOfWork uow, ICurrentUserService current,
        IEmailService email, IOptions<ContactOptions> options)
    {
        _messages = messages;
        _uow = uow;
        _current = current;
        _email = email;
        _options = options.Value;
    }

    public async Task SubmitAsync(ContactMessageCreateDto dto, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(dto.Website)) return; // honeypot filled in: a bot

        var message = new ContactMessage
        {
            Name = dto.Name.Trim(),
            Phone = dto.Phone.Trim(),
            Email = dto.Email.Trim(),
            Subject = dto.Subject.Trim(),
            Message = dto.Message.Trim()
        };
        await _messages.AddAsync(message, ct);
        await _uow.SaveChangesAsync(ct);

        if (!string.IsNullOrWhiteSpace(_options.NotifyEmail))
        {
            string E(string value) => WebUtility.HtmlEncode(value);
            await _email.SendAsync(_options.NotifyEmail, $"ArsaDuragi — yeni mesaj: {message.Subject}",
                $"<p><strong>{E(message.Name)}</strong> ({E(message.Email)}, {E(message.Phone)})</p>" +
                $"<p>{E(message.Message).Replace("\n", "<br>")}</p>", ct);
        }
    }

    public async Task<PagedResult<ContactMessageDto>> GetAsync(ContactMessageFilterDto filter, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        var page = await _messages.GetPagedAsync(filter.UnreadOnly, filter.Page, filter.PageSize, ct);
        return page.Map(ToDto);
    }

    public Task<int> CountUnreadAsync(CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        return _messages.CountUnreadAsync(ct);
    }

    public async Task<ContactMessageDto> SetReadAsync(int id, bool isRead, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        var message = await _messages.GetByIdAsync(id, ct) ?? throw new NotFoundException("Message not found.");
        message.IsRead = isRead;
        await _uow.SaveChangesAsync(ct);
        return ToDto(message);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        var message = await _messages.GetByIdAsync(id, ct) ?? throw new NotFoundException("Message not found.");
        _messages.Remove(message);
        await _uow.SaveChangesAsync(ct);
    }

    private static ContactMessageDto ToDto(ContactMessage m) => new()
    {
        Id = m.Id,
        Name = m.Name,
        Phone = m.Phone,
        Email = m.Email,
        Subject = m.Subject,
        Message = m.Message,
        IsRead = m.IsRead,
        CreatedAt = m.CreatedAt
    };
}
