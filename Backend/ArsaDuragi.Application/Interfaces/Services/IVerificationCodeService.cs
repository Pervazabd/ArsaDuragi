namespace ArsaDuragi.Application.Interfaces.Services;

public enum VerificationPurpose
{
    Registration = 1,
    PasswordReset = 2,
    EmailChange = 3
}

/// <summary>Issues and checks the 6-digit codes sent by e-mail. Codes are single-use and persisted.</summary>
public interface IVerificationCodeService
{
    /// <summary>Creates a new code for the subject, replacing any previous one.
    /// Returns null when a code was issued less than a minute ago (resend throttle).</summary>
    Task<string?> CreateAsync(VerificationPurpose purpose, string subject, CancellationToken ct = default);

    /// <summary>True when the code is correct, unexpired and unused. A wrong code counts as a failed attempt;
    /// after five failed attempts the code stops working.</summary>
    Task<bool> VerifyAsync(VerificationPurpose purpose, string subject, string code, CancellationToken ct = default);

    /// <summary>Marks the code as used so it can never be used again.</summary>
    Task ConsumeAsync(VerificationPurpose purpose, string subject, CancellationToken ct = default);
}
