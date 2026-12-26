using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using System.Text;
using System.Text.RegularExpressions;

namespace ArsaDuragi.Infrastructure.Email;

/// <summary>
/// Builds messages the way spam filters expect from a legitimate sender:
/// a plain-text part next to the HTML part (HTML-only mail scores as suspicious), a complete HTML document
/// with a visible sender name and a footer explaining why the mail was sent, a Message-ID from the sender's
/// domain and a Reply-To address that really exists (no "no-reply").
/// </summary>
public static class EmailMessageBuilder
{
    public static MailMessage Build(EmailOptions options, string to, string subject, string htmlBody)
    {
        var from = new MailAddress(options.FromAddress, options.FromName);
        var message = new MailMessage(from, new MailAddress(to))
        {
            Subject = subject,
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
            HeadersEncoding = Encoding.UTF8
        };
        message.ReplyToList.Add(from);
        message.Headers.Add("Message-ID", $"<{Guid.NewGuid():N}@{from.Host}>");

        var text = ToPlainText(htmlBody) + "\n\n--\n" + options.FromName + "\n" + FooterText;
        var html = Layout(options.FromName, subject, htmlBody);

        // Order matters: clients show the last alternative they understand, so HTML goes last.
        message.AlternateViews.Add(AlternateView.CreateAlternateViewFromString(text, Encoding.UTF8, MediaTypeNames.Text.Plain));
        message.AlternateViews.Add(AlternateView.CreateAlternateViewFromString(html, Encoding.UTF8, MediaTypeNames.Text.Html));
        return message;
    }

    private const string FooterText =
        "Bu məktub ArsaDuragi hesabınızla bağlı əməliyyat üçün avtomatik göndərilib. " +
        "Əgər bu sorğunu siz etməmisinizsə, məktubu nəzərə almayın.";

    private static string Layout(string brand, string title, string content)
    {
        var b = WebUtility.HtmlEncode(brand);
        var t = WebUtility.HtmlEncode(title);
        return $"""
            <!DOCTYPE html>
            <html lang="az">
            <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{t}</title></head>
            <body style="margin:0;padding:0;background:#f4f2ee;font-family:Arial,Helvetica,sans-serif;color:#292725;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2ee;padding:24px 0;">
                <tr><td align="center">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;">
                    <tr><td style="padding:24px 28px 8px;font-size:20px;font-weight:bold;color:#8b6a40;">{b}</td></tr>
                    <tr><td style="padding:8px 28px 24px;font-size:15px;line-height:1.6;">{content}</td></tr>
                    <tr><td style="padding:16px 28px 24px;border-top:1px solid #eeeae3;font-size:12px;line-height:1.5;color:#8a857d;">{WebUtility.HtmlEncode(FooterText)}</td></tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """;
    }

    /// <summary>Readable text version of the HTML: paragraphs and line breaks become new lines.</summary>
    public static string ToPlainText(string html)
    {
        var text = Regex.Replace(html, @"<\s*br\s*/?>", "\n", RegexOptions.IgnoreCase);
        text = Regex.Replace(text, @"</\s*(p|div|h\d|li|tr)\s*>", "\n\n", RegexOptions.IgnoreCase);
        text = Regex.Replace(text, "<[^>]+>", string.Empty);
        text = WebUtility.HtmlDecode(text);
        text = Regex.Replace(text, @"[ \t]+", " ");
        text = Regex.Replace(text, @"\n\s*\n\s*(\n\s*)+", "\n\n");
        return text.Trim();
    }
}
