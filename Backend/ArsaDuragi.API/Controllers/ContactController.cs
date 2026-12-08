using ArsaDuragi.Application.DTOs.Contact;
using ArsaDuragi.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ArsaDuragi.API.Controllers;

/// <summary>The public contact form. The messages are read in the admin panel (/api/admin/contact-messages).</summary>
[Route("api/contact")]
public class ContactController : ApiControllerBase
{
    private readonly IContactService _contact;

    public ContactController(IContactService contact) => _contact = contact;

    [HttpPost]
    [EnableRateLimiting(ArsaDuragi.API.Extensions.ServiceCollectionExtensions.ContactRateLimitPolicy)] // per-IP limit against spam
    public async Task<IActionResult> Submit([FromBody] ContactMessageCreateDto dto, CancellationToken ct)
    {
        await _contact.SubmitAsync(dto, ct);
        return Accepted();
    }
}
