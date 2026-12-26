using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Admin;
using ArsaDuragi.Application.DTOs.Auth;
using ArsaDuragi.Application.Exceptions;
using ArsaDuragi.Application.Interfaces.Repositories;
using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Application.Mappings;

namespace ArsaDuragi.Application.Services;

public sealed class UserService : IUserService
{
    private readonly IUserRepository _users;
    private readonly IRefreshTokenRepository _refreshTokens;
    private readonly IFavoriteRepository _favorites;
    private readonly IVerificationCodeService _codes;
    private readonly IEmailService _email;
    private readonly IUnitOfWork _uow;
    private readonly ICurrentUserService _current;

    public UserService(IUserRepository users, IRefreshTokenRepository refreshTokens, IFavoriteRepository favorites,
        IUnitOfWork uow, ICurrentUserService current, IVerificationCodeService codes, IEmailService email)
    {
        _codes = codes;
        _email = email;
        _users = users;
        _refreshTokens = refreshTokens;
        _favorites = favorites;
        _uow = uow;
        _current = current;
    }

    public async Task<UserDto> GetMeAsync(CancellationToken ct = default)
    {
        var id = OwnershipGuard.RequireUserId(_current);
        var user = await _users.FindByIdAsync(id, ct) ?? throw new NotFoundException("User not found.");
        return await ToDtoAsync(user);
    }

    public async Task<UserDto> UpdateProfileAsync(UpdateProfileDto dto, CancellationToken ct = default)
    {
        var id = OwnershipGuard.RequireUserId(_current);
        var user = await _users.FindByIdAsync(id, ct) ?? throw new NotFoundException("User not found.");

        var fullName = dto.FullName.Trim();
        if (fullName.Length < 2)
            throw new BadRequestException("Full name must contain at least 2 characters.");

        // The e-mail is the verified login identity (a code was sent to it at registration). Changing it here
        // without a new verification would let anyone with a stolen session take over the account.
        var email = dto.Email?.Trim() ?? string.Empty;
        if (email.Length > 0 && !string.Equals(email, user.Email, StringComparison.OrdinalIgnoreCase))
            throw new BadRequestException("Change the e-mail address with the verification code flow (/api/users/me/email/request-change).");

        user.FullName = fullName;
        user.PhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber) ? null : dto.PhoneNumber.Trim();

        var update = await _users.UpdateAsync(user);
        if (!update.Succeeded)
            throw new BadRequestException("Profile update failed.", update.Errors);

        await _uow.SaveChangesAsync(ct);
        return await ToDtoAsync(user);
    }

    public async Task ChangePasswordAsync(ChangePasswordDto dto, CancellationToken ct = default)
    {
        var id = OwnershipGuard.RequireUserId(_current);
        var user = await _users.FindByIdAsync(id, ct) ?? throw new NotFoundException("User not found.");

        if (string.IsNullOrWhiteSpace(dto.CurrentPassword))
            throw new BadRequestException("Current password is required.");
        if (string.IsNullOrWhiteSpace(dto.NewPassword))
            throw new BadRequestException("New password is required.");
        if (dto.NewPassword != dto.ConfirmPassword)
            throw new BadRequestException("New passwords do not match.");
        if (dto.CurrentPassword == dto.NewPassword)
            throw new BadRequestException("New password must be different from the current password.");

        var result = await _users.ChangePasswordAsync(user, dto.CurrentPassword, dto.NewPassword);
        if (!result.Succeeded)
            throw new BadRequestException("Password change failed.", result.Errors);

        await _refreshTokens.RevokeAllForUserAsync(user.Id, ct);
        await _uow.SaveChangesAsync(ct);
    }

    public async Task RequestEmailChangeAsync(EmailChangeRequestDto dto, CancellationToken ct = default)
    {
        var id = OwnershipGuard.RequireUserId(_current);
        var user = await _users.FindByIdAsync(id, ct) ?? throw new NotFoundException("User not found.");
        var newEmail = GmailAddress.Normalize(dto.NewEmail);

        if (string.Equals(newEmail, user.Email, StringComparison.OrdinalIgnoreCase))
            throw new BadRequestException("This is already your e-mail address.");
        if (await _users.FindByEmailAsync(newEmail, ct) is not null || await _users.GmailTwinExistsAsync(newEmail, id, ct))
            throw new ConflictException("Email is already used by another account.");

        var code = await _codes.CreateAsync(VerificationPurpose.EmailChange, EmailChangeSubject(id, newEmail), ct);
        if (code is null)
            throw new BadRequestException("A code was sent less than a minute ago. Please wait before asking again.");

        await _email.SendRequiredAsync(newEmail, "ArsaDuragi e-poçt dəyişikliyi kodu",
            EmailContent.Code("ArsaDuragi hesabınızın e-poçt ünvanını bu ünvana dəyişmək üçün sorğu aldıq.", code), ct);
    }

    public async Task<UserDto> ConfirmEmailChangeAsync(EmailChangeConfirmDto dto, CancellationToken ct = default)
    {
        var id = OwnershipGuard.RequireUserId(_current);
        var user = await _users.FindByIdAsync(id, ct) ?? throw new NotFoundException("User not found.");
        var newEmail = GmailAddress.Normalize(dto.NewEmail);
        var subject = EmailChangeSubject(id, newEmail);

        if (!await _codes.VerifyAsync(VerificationPurpose.EmailChange, subject, dto.Code.Trim(), ct))
            throw new BadRequestException("Invalid or expired verification code.");

        var existing = await _users.FindByEmailAsync(newEmail, ct);
        if ((existing is not null && existing.Id != user.Id) || await _users.GmailTwinExistsAsync(newEmail, user.Id, ct))
            throw new ConflictException("Email is already used by another account.");

        var oldEmail = user.Email;
        user.Email = newEmail;
        user.UserName = newEmail;
        user.EmailConfirmed = true;

        var update = await _users.UpdateAsync(user);
        if (!update.Succeeded)
            throw new BadRequestException("E-mail change failed.", update.Errors);

        await _codes.ConsumeAsync(VerificationPurpose.EmailChange, subject, ct);

        // Tell the old address, so an unexpected change is noticed.
        if (!string.IsNullOrWhiteSpace(oldEmail))
            await _email.SendAsync(oldEmail, "ArsaDuragi hesabınızın e-poçt ünvanı dəyişdirildi",
                EmailContent.Notice("ArsaDuragi hesabınızın e-poçt ünvanı dəyişdirildi.",
                    "Bunu siz etməmisinizsə, dərhal bizimlə əlaqə saxlayın."), ct);

        return await ToDtoAsync(user);
    }

    private static string EmailChangeSubject(string userId, string newEmail) => $"{userId}|{newEmail}";

    public async Task DeleteMyAccountAsync(DeleteAccountDto dto, CancellationToken ct = default)
    {
        var id = OwnershipGuard.RequireUserId(_current);
        var user = await _users.FindByIdAsync(id, ct) ?? throw new NotFoundException("User not found.");

        if (_current.IsAdmin)
            throw new BadRequestException("An administrator account cannot delete itself. Ask another administrator.");

        var check = await _users.CheckCredentialsAsync(user, dto.Password ?? string.Empty);
        if (check == CredentialCheckResult.LockedOut)
            throw new ForbiddenException("Too many failed attempts. The account is temporarily locked.");
        if (check != CredentialCheckResult.Success)
            throw new BadRequestException("The password is incorrect.");

        await DeleteAsync(user, ct);
    }

    public async Task DeleteUserAsync(string userId, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        if (string.Equals(userId, _current.UserId, StringComparison.Ordinal))
            throw new BadRequestException("You cannot delete your own account.");

        var user = await _users.FindByIdAsync(userId, ct) ?? throw new NotFoundException("User not found.");
        await DeleteAsync(user, ct);
    }

    /// <summary>Personal data is removed; listings that reference the account keep working.</summary>
    private async Task DeleteAsync(Domain.Entities.User user, CancellationToken ct)
    {
        await _favorites.RemoveAllForUserAsync(user.Id, ct);
        await _refreshTokens.RevokeAllForUserAsync(user.Id, ct);
        await _uow.SaveChangesAsync(ct);
        await _users.AnonymizeAsync(user);
    }

    public async Task<PagedResult<UserDto>> GetUsersAsync(UserListFilterDto filter, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        var page = await _users.GetPagedAsync(filter.Search, filter.Page, filter.PageSize, ct);

        var items = new List<UserDto>();
        foreach (var user in page.Items) items.Add(await ToDtoAsync(user));

        return new PagedResult<UserDto> { Items = items, Page = page.Page, PageSize = page.PageSize, TotalCount = page.TotalCount };
    }

    public async Task LockUserAsync(string userId, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        if (string.Equals(userId, _current.UserId, StringComparison.Ordinal))
            throw new BadRequestException("You cannot lock your own account.");

        var user = await _users.FindByIdAsync(userId, ct) ?? throw new NotFoundException("User not found.");
        await _users.SetLockedAsync(user, true);

        // A locked user must not be able to keep refreshing tokens.
        await _refreshTokens.RevokeAllForUserAsync(user.Id, ct);
        await _uow.SaveChangesAsync(ct);
    }

    public async Task UnlockUserAsync(string userId, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        var user = await _users.FindByIdAsync(userId, ct) ?? throw new NotFoundException("User not found.");
        await _users.SetLockedAsync(user, false);
    }

    public async Task<UserDto> UpdateUserAsync(string userId, UpdateUserDto dto, CancellationToken ct = default)
    {
        OwnershipGuard.EnsureAdmin(_current);
        var user = await _users.FindByIdAsync(userId, ct) ?? throw new NotFoundException("User not found.");

        var fullName = dto.FullName.Trim();
        var email = dto.Email.Trim();
        if (fullName.Length < 2)
            throw new BadRequestException("Full name must contain at least 2 characters.");
        if (email.Length == 0)
            throw new BadRequestException("Email is required.");
        if (dto.Role != Roles.Admin && dto.Role != Roles.User)
            throw new BadRequestException("Role must be Admin or User.");

        if (string.Equals(userId, _current.UserId, StringComparison.Ordinal) && dto.Role != Roles.Admin)
            throw new BadRequestException("You cannot remove your own Admin role.");

        var existing = await _users.FindByEmailAsync(email, ct);
        if (existing is not null && existing.Id != userId)
            throw new ConflictException("Email is already used by another account.");

        user.FullName = fullName;
        user.Email = email;
        user.UserName = email;
        user.PhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber) ? null : dto.PhoneNumber.Trim();

        var update = await _users.UpdateAsync(user);
        if (!update.Succeeded)
            throw new BadRequestException("User update failed.", update.Errors);

        await _users.SetRolesAsync(user, dto.Role == Roles.Admin
            ? new[] { Roles.User, Roles.Admin }
            : new[] { Roles.User });
        // Roles / e-mail are inside the access token: force a fresh login.
        await _refreshTokens.RevokeAllForUserAsync(user.Id, ct);
        await _uow.SaveChangesAsync(ct);
        return await ToDtoAsync(user);
    }

    private async Task<UserDto> ToDtoAsync(Domain.Entities.User user)
    {
        var dto = user.ToDto();
        dto.Roles = (await _users.GetRolesAsync(user)).ToList();
        return dto;
    }
}
