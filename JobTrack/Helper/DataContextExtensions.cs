using JobTrack.Data;
using JobTrack.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.Helper;

public static class DataContextExtensions
{
    public static async Task EnsureEmailConfirmedAsync(this DataContext db, int userId)
    {
        var confirmed = await db.Users
            .Where(u => u.Id == userId)
            .Select(u => (bool?)u.IsEmailConfirmed)
            .FirstOrDefaultAsync();

        if (confirmed is null)
            throw new UnauthorizedException("USER_NOT_FOUND", "User no longer exists.");

        if (confirmed == false)
            throw new ForbiddenException("EMAIL_NOT_CONFIRMED", "Please confirm your email address first.");
    }
}