using System.ComponentModel.DataAnnotations;
using JobTrack.Enums;

namespace JobTrack.Models;

public class User
{
    public int Id { get; set; }

    [MaxLength(256)]
    public string Email { get; set; } = "";

    public string PasswordHash { get; set; } = "";

    public UserRole Role { get; set; } = UserRole.User;

    [MaxLength(50)]
    public string FirstName { get; set; } = "";

    [MaxLength(50)]
    public string LastName { get; set; } = "";

    [MaxLength(20)]
    public string? Phone { get; set; }

    [MaxLength(100)]
    public string? Headline { get; set; }

    [MaxLength(1000)]
    public string? About { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    public bool IsEmailConfirmed { get; set; }

    [MaxLength(10)]
    public string? EmailConfirmationToken { get; set; }
    public DateTime? EmailTokenExpiry { get; set; }
    public int EmailConfirmationAttempts { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Job> PostedJobs { get; set; } = new List<Job>();
}