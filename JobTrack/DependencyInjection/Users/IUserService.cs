using JobTrack.DTO.Admin;
using JobTrack.DTO.Auth;
using JobTrack.DTO.Common;
using JobTrack.DTO.Users;

namespace JobTrack.DependencyInjection.Users;

public interface IUserService
{
    Task<ProfileResponse> GetProfileAsync(int userId);
    Task<ProfileResponse> UpdateProfileAsync(int userId, UpdateProfileRequest request);
    Task<MessageResponse> ChangePasswordAsync(int userId, ChangePasswordRequest request);

    // used both by DELETE /api/profile (self) and DELETE /api/admin/users/{id} (Admin)
    Task DeleteUserAsync(int userId);

    Task<PagedResult<AdminUserListItemDto>> GetUsersForAdminAsync(string? search, int page, int pageSize);
}