using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Admin;
using ArsaDuragi.Application.DTOs.Auth;

namespace ArsaDuragi.Application.Interfaces.Services;

public interface IUserService
{
    Task<UserDto> GetMeAsync(CancellationToken ct = default);
    Task<UserDto> UpdateProfileAsync(UpdateProfileDto dto, CancellationToken ct = default);
    Task ChangePasswordAsync(ChangePasswordDto dto, CancellationToken ct = default);
    Task RequestEmailChangeAsync(EmailChangeRequestDto dto, CancellationToken ct = default);
    Task<UserDto> ConfirmEmailChangeAsync(EmailChangeConfirmDto dto, CancellationToken ct = default);
    Task DeleteMyAccountAsync(DeleteAccountDto dto, CancellationToken ct = default);

    // Admin only
    Task<PagedResult<UserDto>> GetUsersAsync(UserListFilterDto filter, CancellationToken ct = default);
    Task LockUserAsync(string userId, CancellationToken ct = default);
    Task UnlockUserAsync(string userId, CancellationToken ct = default);
    Task<UserDto> UpdateUserAsync(string userId, UpdateUserDto dto, CancellationToken ct = default);
    Task DeleteUserAsync(string userId, CancellationToken ct = default);
}
