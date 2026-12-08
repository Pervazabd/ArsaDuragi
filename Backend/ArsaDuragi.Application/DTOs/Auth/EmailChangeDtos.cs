namespace ArsaDuragi.Application.DTOs.Auth;

public class EmailChangeRequestDto
{
    public string NewEmail { get; set; } = string.Empty;
}

public class EmailChangeConfirmDto
{
    public string NewEmail { get; set; } = string.Empty;

    /// <summary>The 6-digit code sent to the new address.</summary>
    public string Code { get; set; } = string.Empty;
}
