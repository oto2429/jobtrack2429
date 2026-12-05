using JobTrack.Enums;

namespace JobTrack.Seed;

public class SeedUser
{
    public string Email { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string? Phone { get; set; }
    public string? City { get; set; }
    public string? Headline { get; set; }
    public string? About { get; set; }
    public bool IsEmailConfirmed { get; set; }
}

public class SeedJob
{
    public string Ref { get; set; } = "";
    public string PostedBy { get; set; } = "";   // author email
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string? Requirements { get; set; }
    public decimal? SalaryMin { get; set; }
    public decimal? SalaryMax { get; set; }
    public string Currency { get; set; } = "USD";
    public JobType JobType { get; set; }
    public WorkMode WorkMode { get; set; }
    public ExperienceLevel ExperienceLevel { get; set; }
    public JobCategory Category { get; set; }
    public int? MinYears { get; set; }
    public int? MaxYears { get; set; }
    public string City { get; set; } = "";
    public string Country { get; set; } = "";
    public bool IsUrgent { get; set; }
    public JobStatus Status { get; set; } = JobStatus.Active;
    public int PostedDaysAgo { get; set; }
    public int ExpiresInDays { get; set; }
    public int ViewsCount { get; set; }
    public string CompanyName { get; set; } = "";
}

public class SeedApplication
{
    public string JobRef { get; set; } = "";
    public string ApplicantEmail { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Phone { get; set; } = "";
    public int? YearsOfExperience { get; set; }
    public string Motivation { get; set; } = "";
    public bool HasCv { get; set; }
    public int AppliedDaysAgo { get; set; }
}

public class SeedSavedJob
{
    public string UserEmail { get; set; } = "";
    public string JobRef { get; set; } = "";
    public int SavedDaysAgo { get; set; }
}