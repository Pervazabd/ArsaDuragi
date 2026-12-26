using ArsaDuragi.Application.DTOs.Auth;
using ArsaDuragi.Application.Exceptions;
using ArsaDuragi.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.RateLimiting;

namespace ArsaDuragi.API.Controllers;

/// <summary>
/// Refresh tokens can travel two ways:
/// - Browser (the frontend sends the header <c>X-Auth-Cookie: 1</c>): the refresh token is set as an HttpOnly cookie
///   that JavaScript can never read, and it is blanked out of the JSON body. A cross-site-scripting bug therefore
///   cannot steal it.
/// - Other clients (mobile, Swagger, tests): the refresh token is returned in, and sent back in, the JSON body.
/// </summary>
[Route("api/auth")]
[EnableRateLimiting("auth")]
public class AuthController : ApiControllerBase
{
    public const string CookieModeHeader = "X-Auth-Cookie";
    public const string RefreshCookieName = "arsaDuragi.refresh";
    private const string CookiePath = "/api/auth";

    private readonly IAuthService _auth;

    public AuthController(IAuthService auth) => _auth = auth;

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto, CancellationToken ct)
        => CreatedResponse(Deliver(await _auth.RegisterAsync(dto, ct)), "Registration successful");

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto, CancellationToken ct)
        => Success(Deliver(await _auth.LoginAsync(dto, ct)), "Login successful");

    /// <summary>Exchanges a valid refresh token (body or cookie) for a new access token + a new refresh token (rotation).</summary>
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] RefreshTokenRequestDto? dto, CancellationToken ct)
    {
        var request = new RefreshTokenRequestDto { RefreshToken = TokenFrom(dto) };
        try
        {
            return Success(Deliver(await _auth.RefreshAsync(request, ct)), "Token refreshed successfully");
        }
        catch (UnauthorizedException)
        {
            // A dead cookie must not be retried forever. Other errors (database down, timeouts) keep the cookie.
            // Browser tabs never race here: the frontend refreshes under a cross-tab lock (navigator.locks).
            ClearCookie();
            throw;
        }
    }

    /// <summary>Revokes the refresh token (body or cookie). Anonymous on purpose: the access token may already have expired.</summary>
    [HttpPost("logout")]
    public async Task<IActionResult> Logout([FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] RefreshTokenRequestDto? dto, CancellationToken ct)
    {
        await _auth.LogoutAsync(new RefreshTokenRequestDto { RefreshToken = TokenFrom(dto) }, ct);
        ClearCookie();
        return NoContent();
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] EmailRequestDto dto, CancellationToken ct)
    {
        await _auth.RequestPasswordResetAsync(dto, ct);
        return Accepted();
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto dto, CancellationToken ct)
    {
        await _auth.ResetPasswordAsync(dto, ct);
        return NoContent();
    }

    /// <summary>Checks the registration code only (204 or 400); the code stays valid for /register.</summary>
    [HttpPost("register/verify-code")]
    public async Task<IActionResult> VerifyRegistrationCode([FromBody] VerifyCodeDto dto, CancellationToken ct)
    {
        await _auth.VerifyRegistrationCodeAsync(dto, ct);
        return NoContent();
    }

    /// <summary>Checks the password reset code only (204 or 400); the code stays valid for /reset-password.</summary>
    [HttpPost("reset-password/verify-code")]
    public async Task<IActionResult> VerifyPasswordResetCode([FromBody] VerifyCodeDto dto, CancellationToken ct)
    {
        await _auth.VerifyPasswordResetCodeAsync(dto, ct);
        return NoContent();
    }

    [HttpPost("register/request-verification")]
    public async Task<IActionResult> RequestRegistrationVerification(
        [FromBody] EmailRequestDto dto, CancellationToken ct)
    {
        await _auth.RequestRegistrationVerificationAsync(dto, ct);
        return Accepted();
    }

    private bool CookieMode => Request.Headers.ContainsKey(CookieModeHeader);

    private string TokenFrom(RefreshTokenRequestDto? dto)
        => !string.IsNullOrWhiteSpace(dto?.RefreshToken)
            ? dto.RefreshToken
            : Request.Cookies[RefreshCookieName] ?? string.Empty;

    private AuthResponseDto Deliver(AuthResponseDto auth)
    {
        if (!CookieMode) return auth;

        Response.Cookies.Append(RefreshCookieName, auth.RefreshToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path = CookiePath,
            Expires = new DateTimeOffset(DateTime.SpecifyKind(auth.RefreshTokenExpiresAt, DateTimeKind.Utc))
        });
        auth.RefreshToken = string.Empty;
        return auth;
    }

    private void ClearCookie()
    {
        if (Request.Cookies.ContainsKey(RefreshCookieName))
            Response.Cookies.Delete(RefreshCookieName, new CookieOptions { Path = CookiePath });
    }
}
