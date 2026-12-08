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

        // Gmail delivers name+anything@gmail.com to name@gmail.com: such aliases would allow many accounts per mailbox.
        if (address.User.Contains('+'))
            throw new BadRequestException("Use your Gmail address without a '+' alias.");

        return email;
    }

    /// <summary>
    /// Gmail ignores dots in the name (a.b@gmail.com and ab@gmail.com are one mailbox). The key is the upper-cased
    /// address without any dots, comparable with Identity's NormalizedEmail after removing its dots.
    /// </summary>
    public static string CanonicalKey(string email) => email.Trim().ToUpperInvariant().Replace(".", string.Empty);
}
