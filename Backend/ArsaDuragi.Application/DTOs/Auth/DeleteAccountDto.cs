namespace ArsaDuragi.Application.DTOs.Auth;

/// <summary>Deleting your own account needs the current password, so a stolen session alone cannot do it.</summary>
public class DeleteAccountDto
{
    public string Password { get; set; } = string.Empty;
}
