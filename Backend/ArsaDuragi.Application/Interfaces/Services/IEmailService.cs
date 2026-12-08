namespace ArsaDuragi.Application.Interfaces.Services;

public interface IEmailService
{
    /// <summary>Best effort: never throws, failures are only logged (notifications).</summary>
    Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default);

    /// <summary>
    /// For mails the user is waiting for (verification codes): throws ServiceUnavailableException when the mail
    /// could not be handed to the mail server, so the user is told instead of waiting for a code that never comes.
    /// </summary>
    Task SendRequiredAsync(string to, string subject, string htmlBody, CancellationToken ct = default)
        => SendAsync(to, subject, htmlBody, ct);
}
