using System.Net.Mime;
using ArsaDuragi.Application.Common;
using ArsaDuragi.Infrastructure.Email;
using Xunit;

namespace ArsaDuragi.Tests;

public class EmailMessageBuilderTests
{
    private static readonly EmailOptions Options = new() { FromAddress = "sender@gmail.com", FromName = "ArsaDuragi" };

    [Fact]
    public void Message_has_plain_text_and_html_parts_and_sender_headers()
    {
        using var message = EmailMessageBuilder.Build(Options, "user@gmail.com", "ArsaDuragi qeydiyyat təsdiq kodu",
            EmailContent.Code("Qeydiyyatı tamamlayın.", "065432"));

        Assert.Equal(2, message.AlternateViews.Count);
        Assert.Equal(MediaTypeNames.Text.Plain, message.AlternateViews[0].ContentType.MediaType);
        Assert.Equal(MediaTypeNames.Text.Html, message.AlternateViews[1].ContentType.MediaType);

        var text = new StreamReader(message.AlternateViews[0].ContentStream).ReadToEnd();
        Assert.Contains("065432", text);
        Assert.DoesNotContain("<", text);

        var html = new StreamReader(message.AlternateViews[1].ContentStream).ReadToEnd();
        Assert.StartsWith("<!DOCTYPE html>", html.TrimStart());
        Assert.Contains("065432", html);

        Assert.Equal("sender@gmail.com", Assert.Single(message.ReplyToList).Address);
        Assert.Matches(@"^<[0-9a-f]{32}@gmail\.com>$", message.Headers["Message-ID"]);
    }

    [Fact]
    public void Plain_text_keeps_paragraphs_on_separate_lines()
    {
        var text = EmailMessageBuilder.ToPlainText("<p>Salam,</p><p>Kod:</p><p>123456</p><p>A<br>B &amp; C</p>");
        Assert.Equal("Salam,\n\nKod:\n\n123456\n\nA\nB & C", text);
    }
}
