using System.Net;
using System.Security.Cryptography;
using System.Text;

namespace ArsaDuragi.API.Middlewares;

/// <summary>
/// In production the browser talks to Cloudflare, Cloudflare's proxy function calls Render, and Render's load
/// balancer calls the API. Without help every visitor would share Cloudflare's IP, so the per-IP login limit would
/// be shared too. The proxy sends the visitor's IP in X-Client-IP together with a secret only it knows
/// (ForwardedHeaders:ProxySecret); only then is that IP used. Anyone calling the API directly cannot fake it.
/// </summary>
public sealed class TrustedProxyClientIpMiddleware
{
    public const string SecretHeader = "X-Proxy-Secret";
    public const string ClientIpHeader = "X-Client-IP";

    private readonly RequestDelegate _next;
    private readonly byte[] _secret;

    public TrustedProxyClientIpMiddleware(RequestDelegate next, IConfiguration configuration)
    {
        _next = next;
        _secret = Encoding.UTF8.GetBytes(configuration["ForwardedHeaders:ProxySecret"] ?? string.Empty);
    }

    public Task InvokeAsync(HttpContext context)
    {
        if (_secret.Length > 0 &&
            context.Request.Headers.TryGetValue(SecretHeader, out var sent) &&
            CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(sent.ToString()), _secret) &&
            IPAddress.TryParse(context.Request.Headers[ClientIpHeader].ToString(), out var clientIp))
        {
            context.Connection.RemoteIpAddress = clientIp;
        }

        // The secret must never travel further (logs, controllers).
        context.Request.Headers.Remove(SecretHeader);
        return _next(context);
    }
}
