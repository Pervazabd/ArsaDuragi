using ArsaDuragi.Persistence.Context;
using Xunit;

namespace ArsaDuragi.Tests;

public class ConnectionStringsTests
{
    [Fact]
    public void Neon_url_becomes_an_npgsql_connection_string()
    {
        var result = ConnectionStrings.ToNpgsql("postgresql://app%40user:p%40ss@ep-cool-1.eu-central-1.aws.neon.tech/arsaduragi?sslmode=require&channel_binding=require");

        Assert.Contains("Host=ep-cool-1.eu-central-1.aws.neon.tech", result);
        Assert.Contains("Database=arsaduragi", result);
        Assert.Contains("Username=app@user", result);
        Assert.Contains("Password=p@ss", result);
        Assert.Contains("SSL Mode=Require", result);
    }

    [Fact]
    public void Keyword_strings_are_left_alone()
        => Assert.Equal("Host=x;Database=y", ConnectionStrings.ToNpgsql("Host=x;Database=y"));
}
