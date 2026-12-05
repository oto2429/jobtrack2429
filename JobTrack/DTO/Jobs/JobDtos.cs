using JobTrack.Enums;

namespace JobTrack.DTO.Jobs;

public class AddJobRequest
{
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
    public DateOnly ExpiresAt { get; set; }   // format: 2027-03-01
    public string CompanyName { get; set; } = "";
    public JobStatus Status { get; set; } = JobStatus.Active; // Draft or Active
}

public class EditJobRequest : AddJobRequest { }

public class JobFilterRequest
{
    public string? Search { get; set; }                 // title, company
    public decimal? SalaryMin { get; set; }
    public decimal? SalaryMax { get; set; }
    public List<JobType>? JobTypes { get; set; }
    public List<ExperienceLevel>? ExperienceLevels { get; set; }
    public List<WorkMode>? WorkModes { get; set; }
    public JobCategory? Category { get; set; }
    public string? City { get; set; }
    public bool? IsUrgent { get; set; }
    public string SortBy { get; set; } = "newest";      // newest, salary, applicants
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}

public class JobListItemDto
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string CompanyName { get; set; } = "";
    public JobType JobType { get; set; }
    public WorkMode WorkMode { get; set; }
    public ExperienceLevel ExperienceLevel { get; set; }
    public JobCategory Category { get; set; }
    public int? MinYears { get; set; }
    public int? MaxYears { get; set; }
    public string City { get; set; } = "";
    public string Country { get; set; } = "";
    public DateTime PostedAt { get; set; }
    public decimal? SalaryMin { get; set; }
    public decimal? SalaryMax { get; set; }
    public string Currency { get; set; } = "";
    public bool IsUrgent { get; set; }
    public JobStatus Status { get; set; }
    public int ApplicantsCount { get; set; }
    public bool IsSaved { get; set; }
}

public class JobDetailsDto
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string? Requirements { get; set; }
    public decimal? SalaryMin { get; set; }
    public decimal? SalaryMax { get; set; }
    public string Currency { get; set; } = "";
    public JobType JobType { get; set; }
    public WorkMode WorkMode { get; set; }
    public ExperienceLevel ExperienceLevel { get; set; }
    public JobCategory Category { get; set; }
    public int? MinYears { get; set; }
    public int? MaxYears { get; set; }
    public string City { get; set; } = "";
    public string Country { get; set; } = "";
    public bool IsUrgent { get; set; }
    public JobStatus Status { get; set; }
    public DateTime PostedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public int ViewsCount { get; set; }
    public string CompanyName { get; set; } = "";
    public int PostedByUserId { get; set; }
    public string PostedByName { get; set; } = "";
    public int ApplicantsCount { get; set; }
    public bool IsSaved { get; set; }
    public bool HasApplied { get; set; }
    public bool IsOwner { get; set; }
}

public class FilterCountsDto
{
    public int Total { get; set; }
    public int UrgentCount { get; set; }
    public Dictionary<string, int> JobTypes { get; set; } = new();
    public Dictionary<string, int> ExperienceLevels { get; set; } = new();
    public Dictionary<string, int> WorkModes { get; set; } = new();
    public Dictionary<string, int> Categories { get; set; } = new();
}