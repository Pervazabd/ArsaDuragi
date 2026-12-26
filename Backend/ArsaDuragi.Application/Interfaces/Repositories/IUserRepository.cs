using ArsaDuragi.Application.Common;
using ArsaDuragi.Domain.Entities;

namespace ArsaDuragi.Application.Interfaces.Repositories;

public interface IUserRepository
{
    Task<User?> FindByIdAsync(string id, CancellationToken ct = default);
    Task<User?> FindByEmailAsync(string email, CancellationToken ct = default);

    /// <summary>True when another account uses the same Gmail mailbox written with different dots (a.b@ vs ab@).</summary>
    Task<bool> GmailTwinExistsAsync(string email, string? exceptUserId = null, CancellationToken ct = default);

    Task<IdentityOperationResult> CreateAsync(User user, string password);
    Task AddToRoleAsync(User user, string role);
    Task<IList<string>> GetRolesAsync(User user);
    Task SetRolesAsync(User user, IEnumerable<string> roles);
    Task<IdentityOperationResult> UpdateAsync(User user);
    Task<IdentityOperationResult> ChangePasswordAsync(User user, string currentPassword, string newPassword);

    /// <summary>Verifies the password and applies the lockout policy (5 wrong passwords => locked for 15 minutes).</summary>
    Task<CredentialCheckResult> CheckCredentialsAsync(User user, string password);

    Task<bool> IsLockedOutAsync(User user);
    Task SetLockedAsync(User user, bool locked);

    Task<PagedResult<User>> GetPagedAsync(string? search, int page, int pageSize, CancellationToken ct = default);
    Task<string> GeneratePasswordResetTokenAsync(User user);

    /// <summary>
    /// Removes the personal data of a user (name, e-mail, phone, password, roles) and locks the account for good.
    /// The row itself stays so listings that reference it keep working.
    /// </summary>
    Task AnonymizeAsync(User user);
    Task<IdentityOperationResult> ResetPasswordAsync(User user, string token, string password);
}
