using FluentValidation;
using JobTrack.Data;
using JobTrack.DependencyInjection.Files;
using JobTrack.DTO.Auth;
using JobTrack.DTO.Users;
using JobTrack.Exceptions;
using JobTrack.Helper;
using JobTrack.Models;
using JobTrack.Validators;
using Microsoft.EntityFrameworkCore;
using JobTrack.DTO.Admin;
using JobTrack.DTO.Common;
using JobTrack.Enums;

namespace JobTrack.DependencyInjection.Users;

public class UserService : IUserService
{
    private readonly DataContext _db;
    private readonly IFileService _files;
    private readonly IValidator<UpdateProfileRequest> _updateValidator;
    private readonly IValidator<ChangePasswordRequest> _changePasswordValidator;

    public UserService(
        DataContext db,
        IFileService files,
        IValidator<UpdateProfileRequest> updateValidator,
        IValidator<ChangePasswordRequest> changePasswordValidator)
    {
        _db = db;
        _files = files;
        _updateValidator = updateValidator;
        _changePasswordValidator = changePasswordValidator;
    }

    public async Task<ProfileResponse> GetProfileAsync(int userId)
    {
        var user = await FindUserAsync(userId);
        return user.ToProfileResponse();
    }

    public async Task<ProfileResponse> UpdateProfileAsync(int userId, UpdateProfileRequest request)
    {
        await _updateValidator.ValidateOrThrowAsync(request);
        var user = await FindUserAsync(userId);

        user.FirstName = request.FirstName.Trim();
        user.LastName = request.LastName.Trim();
        user.Phone = NullIfEmpty(request.Phone);
        user.Headline = NullIfEmpty(request.Headline);
        user.About = NullIfEmpty(request.About);
        user.City = NullIfEmpty(request.City);

        await _db.SaveChangesAsync();
        return user.ToProfileResponse();
    }

    public async Task<MessageResponse> ChangePasswordAsync(int userId, ChangePasswordRequest request)
    {
        await _changePasswordValidator.ValidateOrThrowAsync(request);
        var user = await FindUserAsync(userId);

        if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            throw new BadRequestException("INVALID_CURRENT_PASSWORD", "Current password is incorrect.");

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        await _db.SaveChangesAsync();

        return new MessageResponse { Message = "Password changed successfully." };
    }

 
    // ---------- delete user (hard delete) ----------

    public async Task DeleteUserAsync(int userId)
    {
        var user = await _db.Users.FindAsync(userId)
            ?? throw new NotFoundException("USER_NOT_FOUND", "User was not found.");

        if (user.Role == UserRole.Admin)
            throw new ForbiddenException("ADMIN_CANNOT_BE_DELETED", "An admin account cannot be deleted.");


        // CV file paths are collected before the database rows disappear:
        // the user's own applications and the applications received on the user's jobs
        var cvPaths = await _db.JobApplications
            .Where(a => a.UserId == userId ||
                        _db.Jobs.Any(j => j.Id == a.JobId && j.PostedByUserId == userId))
            .Select(a => a.CvFilePath)
            .ToListAsync();

        await using var tx = await _db.Database.BeginTransactionAsync();

        // Restrict relations (SQL Server allows only one cascade path) are removed by hand
        await _db.JobApplications.Where(a => a.UserId == userId).ExecuteDeleteAsync();
        await _db.SavedJobs.Where(s => s.UserId == userId).ExecuteDeleteAsync();

        // Cascade: the user's jobs + their applications and saved jobs + refresh tokens
        await _db.Users.Where(u => u.Id == userId).ExecuteDeleteAsync();

        await tx.CommitAsync();

        // files are deleted only after the database was updated;
        // a file problem must not damage the database
        foreach (var path in cvPaths) _files.DeleteCv(path);
    }

    // ---------- admin: users list ----------

    public async Task<PagedResult<AdminUserListItemDto>> GetUsersForAdminAsync(string? search, int page, int pageSize)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        // only regular users are listed, admins are never shown
        var query = _db.Users.AsNoTracking().Where(u => u.Role == UserRole.User);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(u => u.Email.Contains(term)
                                     || u.FirstName.Contains(term)
                                     || u.LastName.Contains(term)
                                     || (u.FirstName + " " + u.LastName).Contains(term));
        }

        var total = await query.CountAsync();

        var items = await query
            .OrderByDescending(u => u.CreatedAt)
            .ThenByDescending(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new AdminUserListItemDto
            {
                Id = u.Id,
                Email = u.Email,
                FirstName = u.FirstName,
                LastName = u.LastName,
                City = u.City,
                IsEmailConfirmed = u.IsEmailConfirmed,
                CreatedAt = u.CreatedAt,
                JobsCount = u.PostedJobs.Count,
                ApplicationsCount = _db.JobApplications.Count(a => a.UserId == u.Id)
            })
            .ToListAsync();

        return new PagedResult<AdminUserListItemDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }
    // ---------- helpers ----------

    private async Task<User> FindUserAsync(int userId)
    {
        return await _db.Users.FindAsync(userId)
            ?? throw new NotFoundException("USER_NOT_FOUND", "User was not found.");
    }

    private static string? NullIfEmpty(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}