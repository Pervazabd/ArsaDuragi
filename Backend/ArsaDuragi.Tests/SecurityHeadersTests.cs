using System.Net;
using ArsaDuragi.API.Middlewares;
using Xunit;

namespace ArsaDuragi.Tests;

public class SecurityHeadersTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;

    public SecurityHeadersTests(ApiFactory factory) => _factory = factory;

    [Theory]
    [InlineData("/api/cities")]        // a normal API answer
    [InlineData("/api/does-not-exist")] // an error answer
    [InlineData("/health")]
    public async Task Every_response_carries_the_browser_security_headers(string path)
    {
        using var client = _factory.CreateClient();
        var response = await client.GetAsync(path);

        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
        Assert.Equal("strict-origin-when-cross-origin", response.Headers.GetValues("Referrer-Policy").Single());
        Assert.Equal(SecurityHeadersMiddleware.ContentSecurityPolicy, response.Headers.GetValues("Content-Security-Policy").Single());
    }
}
