using System.ComponentModel.DataAnnotations;
using JobTrack.Enums;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.Models;

public class Job
{
    public int Id { get; set; }

    [MaxLength(100)]
    public string Title { get; set; } = "";

    public string Description { get; set; } = "";
    public string? Requirements { get; set; }

    [Precision(18, 2)]
    public decimal? SalaryMin { get; set; }

    [Precision(18, 2)]
    public decimal? SalaryMax { get; set; }

    [MaxLength(3)]
    public string Currency { get; set; } = "USD";

    public JobType JobType { get; set; }
    public WorkMode WorkMode { get; set; }
    public ExperienceLevel ExperienceLevel { get; set; }
    public JobCategory Category { get; set; }

    public int? MinYears { get; set; }
    public int? MaxYears { get; set; }

    [MaxLength(100)]
    public string City { get; set; } = "";

    [MaxLength(100)]
    public string Country { get; set; } = "";

    public bool IsUrgent { get; set; }
    public JobStatus Status { get; set; } = JobStatus.Active;

    public DateTime PostedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }

    public int ViewsCount { get; set; }

    [MaxLength(100)]
    public string CompanyName { get; set; } = "";

    public int PostedByUserId { get; set; }
    public User PostedByUser { get; set; } = null!;
}