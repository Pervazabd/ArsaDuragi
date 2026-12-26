using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Exceptions;
using Xunit;

namespace ArsaDuragi.Tests;

public class GmailAddressTests
{
    [Fact]
    public void Plus_aliases_are_refused()
        => Assert.Throws<BadRequestException>(() => GmailAddress.Normalize("name+shop@gmail.com"));

    [Fact]
    public void Address_is_trimmed_and_lower_cased()
        => Assert.Equal("ali.veli@gmail.com", GmailAddress.Normalize("  Ali.Veli@Gmail.com "));

    [Fact]
    public void Dotted_and_undotted_forms_share_one_key()
        => Assert.Equal(GmailAddress.CanonicalKey("ali.veli@gmail.com"), GmailAddress.CanonicalKey("ALIVELI@GMAIL.COM"));
}
