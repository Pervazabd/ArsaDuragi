using System.Net;
using ArsaDuragi.API.Middlewares;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace ArsaDuragi.Tests;

public class TrustedProxyClientIpMiddlewareTests
{
    private static async Task<IPAddress?> Run(string? configuredSecret, string? sentSecret, string clientIp)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["ForwardedHeaders:ProxySecret"] = configuredSecret })
            .Build();

        IPAddress? seen = null;
        var middleware = new TrustedProxyClientIpMiddleware(ctx => { seen = ctx.Connection.RemoteIpAddress; return Task.CompletedTask; }, configuration);

        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("10.0.0.1"); // the proxy
        context.Request.Headers[TrustedProxyClientIpMiddleware.ClientIpHeader] = clientIp;
        if (sentSecret is not null) context.Request.Headers[TrustedProxyClientIpMiddleware.SecretHeader] = sentSecret;

        await middleware.InvokeAsync(context);
        Assert.False(context.Request.Headers.ContainsKey(TrustedProxyClientIpMiddleware.SecretHeader));
        return seen;
    }

    [Fact]
    public async Task Uses_the_visitor_ip_when_the_proxy_secret_matches()
        => Assert.Equal(IPAddress.Parse("203.0.113.7"), await Run("s3cret-value", "s3cret-value", "203.0.113.7"));

    [Fact]
    public async Task Ignores_a_faked_header_without_the_right_secret()
    {
        Assert.Equal(IPAddress.Parse("10.0.0.1"), await Run("s3cret-value", "guess", "203.0.113.7"));
        Assert.Equal(IPAddress.Parse("10.0.0.1"), await Run("s3cret-value", null, "203.0.113.7"));
        Assert.Equal(IPAddress.Parse("10.0.0.1"), await Run(null, "", "203.0.113.7"));
    }
}
