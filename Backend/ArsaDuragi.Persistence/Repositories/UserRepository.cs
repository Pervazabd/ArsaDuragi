using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.Interfaces.Repositories;
using ArsaDuragi.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ArsaDuragi.Persistence.Repositories;

/// <summary>Thin wrapper around ASP.NET Core Identity's UserManager so the Application layer stays free of Identity details.</summary>
public class UserRepository : IUserRepository
{
    private readonly UserManager<User> _userManager;

    public UserRepository(UserManager<User> userManager) => _userManager = userManager;

    public Task<User?> FindByIdAsync(string id, CancellationToken ct = default)
        => _userManager.FindByIdAsync(id);

    public Task<User?> FindByEmailAsync(string email, CancellationToken ct = default)
        => _userManager.FindByEmailAsync(email);

    public Task<bool> GmailTwinExistsAsync(string email, string? exceptUserId = null, CancellationToken ct = default)
    {
        var key = GmailAddress.CanonicalKey(email);
        return _userManager.Users.AnyAsync(u =>
            u.NormalizedEmail != null &&
            u.NormalizedEmail.EndsWith("@GMAIL.COM") &&
            u.NormalizedEmail.Replace(".", "") == key &&
            (exceptUserId == null || u.Id != exceptUserId), ct);
    }

    public async Task<IdentityOperationResult> CreateAsync(User user, string password)
    {
        var result = await _userManager.CreateAsync(user, password);
        return new IdentityOperationResult(result.Succeeded, result.Errors.Select(e => e.Description).ToList());
    }

    public async Task AddToRoleAsync(User user, string role)
    {
        var result = await _userManager.AddToRoleAsync(user, role);
        if (!result.Succeeded)
            throw new InvalidOperationException("Could not assign role: " + string.Join("; ", result.Errors.Select(e => e.Description)));
    }

    public Task<IList<string>> GetRolesAsync(User user) => _userManager.GetRolesAsync(user);

    public async Task SetRolesAsync(User user, IEnumerable<string> roles)
    {
        var currentRoles = await _userManager.GetRolesAsync(user);
        var result = await _userManager.RemoveFromRolesAsync(user, currentRoles);
        if (!result.Succeeded)
            throw new InvalidOperationException("Could not update roles: " + string.Join("; ", result.Errors.Select(e => e.Description)));

        result = await _userManager.AddToRolesAsync(user, roles);
        if (!result.Succeeded)
            throw new InvalidOperationException("Could not update roles: " + string.Join("; ", result.Errors.Select(e => e.Description)));
    }

    public async Task<IdentityOperationResult> UpdateAsync(User user)
    {
        var result = await _userManager.UpdateAsync(user);
        return new IdentityOperationResult(result.Succeeded, result.Errors.Select(e => e.Description).ToList());
    }

    public async Task<IdentityOperationResult> ChangePasswordAsync(
        User user, string currentPassword, string newPassword)
    {
        var result = await _userManager.ChangePasswordAsync(user, currentPassword, newPassword);
        return new IdentityOperationResult(
            result.Succeeded,
            result.Errors.Select(e => e.Description).ToList());
    }

    public async Task<CredentialCheckResult> CheckCredentialsAsync(User user, string password)
    {
        if (await _userManager.IsLockedOutAsync(user)) return CredentialCheckResult.LockedOut;

        if (await _userManager.CheckPasswordAsync(user, password))
        {
            await _userManager.ResetAccessFailedCountAsync(user);
            return CredentialCheckResult.Success;
        }

        await _userManager.AccessFailedAsync(user); // counts the failure and locks after the configured maximum
        return await _userManager.IsLockedOutAsync(user) ? CredentialCheckResult.LockedOut : CredentialCheckResult.InvalidPassword;
    }

    public Task<bool> IsLockedOutAsync(User user) => _userManager.IsLockedOutAsync(user);

    public async Task SetLockedAsync(User user, bool locked)
    {
        await _userManager.SetLockoutEnabledAsync(user, true);
        await _userManager.SetLockoutEndDateAsync(user, locked ? DateTimeOffset.MaxValue : null);
        if (!locked) await _userManager.ResetAccessFailedCountAsync(user);
    }

    public async Task<PagedResult<User>> GetPagedAsync(string? search, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Clamp(page, 1, 100_000); // upper bound: (page - 1) * pageSize must not overflow
        pageSize = Math.Clamp(pageSize, 1, 100);

        var deletedSuffix = "@" + DeletedUsers.EmailDomain;
        var query = _userManager.Users.AsNoTracking().Where(u => u.Email == null || !u.Email.EndsWith(deletedSuffix));
        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = LikePattern.Contains(search);
            query = query.Where(u => EF.Functions.Like(u.FullName.ToLower(), pattern, LikePattern.Escape) ||
                                     (u.Email != null && EF.Functions.Like(u.Email.ToLower(), pattern, LikePattern.Escape)));
        }

        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(u => u.CreatedAt).ThenBy(u => u.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        return new PagedResult<User> { Items = items, Page = page, PageSize = pageSize, TotalCount = total };
    }
    public async Task AnonymizeAsync(User user)
    {
        var placeholder = $"deleted-{user.Id}@{DeletedUsers.EmailDomain}";

        var roles = await _userManager.GetRolesAsync(user);
        if (roles.Count > 0) await _userManager.RemoveFromRolesAsync(user, roles);
        if (await _userManager.HasPasswordAsync(user)) await _userManager.RemovePasswordAsync(user);

        user.FullName = DeletedUsers.DisplayName;
        user.Email = placeholder;
        user.UserName = placeholder;
        user.EmailConfirmed = false;
        user.PhoneNumber = null;
        user.PhoneNumberConfirmed = false;
        user.LockoutEnabled = true;
        user.LockoutEnd = DateTimeOffset.MaxValue;

        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
            throw new InvalidOperationException("Could not delete the account: " + string.Join("; ", result.Errors.Select(e => e.Description)));

        await _userManager.UpdateSecurityStampAsync(user);
    }

    public Task<string> GeneratePasswordResetTokenAsync(User user)
    => _userManager.GeneratePasswordResetTokenAsync(user);

    public async Task<IdentityOperationResult> ResetPasswordAsync(
        User user, string token, string password)
    {
        var result = await _userManager.ResetPasswordAsync(user, token, password);
        return new IdentityOperationResult(
            result.Succeeded,
            result.Errors.Select(e => e.Description).ToList());
    }
}
