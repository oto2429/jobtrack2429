namespace JobTrack.DTO.Analytics;

public class TopJobDto
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public int ApplicationsCount { get; set; }
}

public class EmployerStatsDto
{
    public int TotalJobs { get; set; }
    public int ActiveJobs { get; set; }      // Active and not expired
    public int ExpiredJobs { get; set; }     // Active but the expiration date has passed
    public int ClosedJobs { get; set; }
    public int DraftJobs { get; set; }
    public int TotalViews { get; set; }
    public int TotalApplications { get; set; }
    public List<TopJobDto> TopJobs { get; set; } = new();
}

public class CandidateStatsDto
{
    public int TotalApplications { get; set; }
    public int SavedJobsCount { get; set; }
}

public class ProfileAnalyticsResponse
{
    public EmployerStatsDto EmployerStats { get; set; } = new();
    public CandidateStatsDto CandidateStats { get; set; } = new();
}