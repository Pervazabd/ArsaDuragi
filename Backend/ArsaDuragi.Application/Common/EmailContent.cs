using System.Net;

namespace ArsaDuragi.Application.Common;

/// <summary>
/// Bodies of the e-mails. A short explanation, the code clearly separated, how long it is valid and what to do
/// if the person did not ask for it: such content reads as a normal transactional mail, not as spam.
/// The layout (header, footer, plain-text part) is added by the e-mail service.
/// </summary>
public static class EmailContent
{
    public static string Code(string purpose, string code)
        => $"<p>Salam,</p>" +
           $"<p>{WebUtility.HtmlEncode(purpose)} Təsdiq kodunuz:</p>" +
           $"<p style=\"font-size:30px;font-weight:bold;letter-spacing:8px;margin:16px 0;color:#292725;\">{code}</p>" +
           "<p>Kod 30 dəqiqə etibarlıdır. Təhlükəsizliyiniz üçün kodu heç kimlə paylaşmayın.</p>" +
           "<p>Hörmətlə,<br>ArsaDuragi komandası</p>";

    public static string Notice(params string[] paragraphs)
        => "<p>Salam,</p>" +
           string.Concat(paragraphs.Select(p => $"<p>{p}</p>")) +
           "<p>Hörmətlə,<br>ArsaDuragi komandası</p>";
}
