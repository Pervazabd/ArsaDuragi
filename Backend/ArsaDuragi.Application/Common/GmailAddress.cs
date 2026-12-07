using System.Net.Mail;
using ArsaDuragi.Application.Exceptions;

namespace ArsaDuragi.Application.Common;

/// <summary>Accounts are tied to a verified @gmail.com address (registration and e-mail change use the same rule).</summary>
public static class GmailAddress
{
    public static string Normalize(string? value)
    {
        var email = (value ?? string.Empty).Trim().ToLowerInvariant();
        if (!MailAddress.TryCreate(email, out var address) ||
            address.Address != email || address.Host != "gmail.com")
        {
            throw new BadRequestException("A valid @gmail.com address is required.");
        }

        return email;
    }
}
