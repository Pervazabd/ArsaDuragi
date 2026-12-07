using System.Net;
using System.Net.Mail;
using System.Text.RegularExpressions;
using ArsaDuragi.Application.Interfaces.Services;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ArsaDuragi.Infrastructure.Email;

/// <summary>
/// E-mail abstraction implementation. Sends through SMTP only when Email:Enabled=true, otherwise it just logs.
/// It never throws: a failing mail server must not break approving a listing.
/// </summary>
public sealed class EmailService : IEmailService
{
    private readonly EmailOptions _options;
    private readonly ILogger<EmailService> _logger;
    private readonly IHostEnvironment _env;

    public EmailService(IOptions<EmailOptions> options, ILogger<EmailService> logger, IHostEnvironment env)
    {
        _options = options.Value;
        _logger = logger;
        _env = env;
    }

    public async Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default)
    {
        if (!_options.Enabled || string.IsNullOrWhiteSpace(_options.Host))
        {
            if (_env.IsDevelopment())
            {
                // Development only: without SMTP the 6-digit codes would be invisible and nobody could register.
                _logger.LogWarning("E-mail not sent (SMTP disabled). To: {To}, Subject: {Subject}, Body: {Body}",
                    to, subject, ToPlainText(htmlBody));
            }
            else
            {
                _logger.LogWarning("E-mail not sent because SMTP is not configured (Email:Enabled / Email:Host). " +
                                   "Registration and password reset codes cannot reach users. Subject: {Subject}", subject);
            }
            return;
        }

        try
        {
            using var message = new MailMessage(new MailAddress(_options.FromAddress, _options.FromName), new MailAddress(to))
            {
                Subject = subject,
                Body = htmlBody,
                IsBodyHtml = true
            };

            using var client = new SmtpClient(_options.Host, _options.Port)
            {
                EnableSsl = _options.EnableSsl,
                Credentials = string.IsNullOrWhiteSpace(_options.Username)
                    ? null
                    : new NetworkCredential(_options.Username, _options.Password)
            };

            await client.SendMailAsync(message, ct);
            _logger.LogInformation("SMTP accepted the e-mail for delivery.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send e-mail to {To}", to);
        }
    }

    private static string ToPlainText(string html)
        => WebUtility.HtmlDecode(Regex.Replace(html, "<[^>]+>", " ")).Trim();
}
