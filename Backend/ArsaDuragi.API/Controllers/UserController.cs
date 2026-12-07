using ArsaDuragi.Application.DTOs.PropertyAd;
using ArsaDuragi.Application.DTOs.Auth;
using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ArsaDuragi.API.Controllers;

[Authorize]
[Route("api/users")]
public class UserController : ApiControllerBase
{
    private readonly IUserService _users;
    private readonly IPropertyAdService _properties;

    public UserController(IUserService users, IPropertyAdService properties)
    {
        _users = users;
        _properties = properties;
    }

    [HttpGet("me")]
    public async Task<IActionResult> Me(CancellationToken ct)
        => Success(await _users.GetMeAsync(ct), "Profile retrieved successfully");

    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe([FromBody] UpdateProfileDto dto, CancellationToken ct)
        => Success(await _users.UpdateProfileAsync(dto, ct), "Profile updated successfully");

    [HttpPut("me/password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto, CancellationToken ct)
    {
        await _users.ChangePasswordAsync(dto, ct);
        return NoContent();
    }

    /// <summary>Sends a 6-digit code to the new address. The change happens only after /email/confirm.</summary>
    [HttpPost("me/email/request-change")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RequestEmailChange([FromBody] EmailChangeRequestDto dto, CancellationToken ct)
    {
        await _users.RequestEmailChangeAsync(dto, ct);
        return Accepted();
    }

    [HttpPost("me/email/confirm")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ConfirmEmailChange([FromBody] EmailChangeConfirmDto dto, CancellationToken ct)
        => Success(await _users.ConfirmEmailChangeAsync(dto, ct), "E-mail address changed successfully");

    /// <summary>Deletes (anonymizes) my account. Needs the current password.</summary>
    [HttpDelete("me")]
    public async Task<IActionResult> DeleteMe([FromBody] DeleteAccountDto dto, CancellationToken ct)
    {
        await _users.DeleteMyAccountAsync(dto, ct);
        return NoContent();
    }

    /// <summary>All of my listings, including Pending / Rejected ones. Optional ?status=Pending filter.</summary>
    [HttpGet("me/properties")]
    public async Task<IActionResult> MyProperties([FromQuery] PropertyAdFilterDto filter, [FromQuery] PropertyStatus? status, CancellationToken ct)
        => Success(await _properties.GetMineAsync(filter, status, ct), "Your properties retrieved successfully");
}
