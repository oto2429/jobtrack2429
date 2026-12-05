using System.ComponentModel.DataAnnotations;

namespace JobTrack.Models;

public class JobApplication
{
    public int Id { get; set; }

    public int JobId { get; set; }
    public int UserId { get; set; }

    [MaxLength(50)]
    public string FirstName { get; set; } = "";

    [MaxLength(50)]
    public string LastName { get; set; } = "";

    [MaxLength(256)]
    public string Email { get; set; } = "";

    [MaxLength(20)]
    public string Phone { get; set; } = "";

    public int? YearsOfExperience { get; set; }

    [MaxLength(2000)]
    public string Motivation { get; set; } = "";

    public string? CvFilePath { get; set; }

    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
}