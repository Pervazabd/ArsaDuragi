namespace ArsaDuragi.Domain.Entities;

/// <summary>
/// A short-lived 6-digit e-mail code (registration or password reset). Stored in the database so codes survive
/// an API restart and work when several API instances run. Only a hash of the code is stored.
/// There is at most one row per (Purpose, Subject); requesting a new code replaces the old one.
/// </summary>
public class EmailVerificationCode : BaseEntity
{
    /// <summary>"Registration" or "PasswordReset".</summary>
    public string Purpose { get; set; } = string.Empty;

    /// <summary>The normalized e-mail (registration) or the user id (password reset).</summary>
    public string Subject { get; set; } = string.Empty;

    public string CodeHash { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public DateTime ResendAfter { get; set; }
    public int FailedAttempts { get; set; }

    /// <summary>Set once the code was used successfully; a consumed code never works again.</summary>
    public DateTime? ConsumedAt { get; set; }
}
