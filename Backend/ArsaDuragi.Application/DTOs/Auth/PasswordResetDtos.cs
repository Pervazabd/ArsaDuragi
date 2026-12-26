namespace ArsaDuragi.Application.DTOs.Auth;

public class EmailRequestDto
{
    public string Email { get; set; } = string.Empty;
}

public sealed class ResetPasswordDto : EmailRequestDto
{
    public string Token { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
    public string ConfirmPassword { get; set; } = string.Empty;
}
/// <summary>Checks an e-mailed 6-digit code before the rest of the form is shown. The code stays usable.</summary>
public sealed class VerifyCodeDto : EmailRequestDto
{
    public string Code { get; set; } = string.Empty;
}
