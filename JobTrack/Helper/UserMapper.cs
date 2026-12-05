using JobTrack.DTO.Users;
using JobTrack.Models;

namespace JobTrack.Helper;

public static class UserMapper
{
    public static ProfileResponse ToProfileResponse(this User user) => new()
    {
        Id = user.Id,
        Email = user.Email,
        FirstName = user.FirstName,
        LastName = user.LastName,
        Phone = user.Phone,
        Headline = user.Headline,
        About = user.About,
        City = user.City,
        Role = user.Role,
        IsEmailConfirmed = user.IsEmailConfirmed,
        CreatedAt = user.CreatedAt
    };
}