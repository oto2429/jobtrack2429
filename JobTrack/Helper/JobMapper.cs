using JobTrack.DTO.Jobs;
using JobTrack.Models;

namespace JobTrack.Helper;

public static class JobMapper
{
    // copies the editable fields of a request into the entity (used by Add and Edit)
    public static void ApplyRequest(this Job job, AddJobRequest r)
    {
        job.Title = r.Title.Trim();
        job.Description = r.Description.Trim();
        job.Requirements = string.IsNullOrWhiteSpace(r.Requirements) ? null : r.Requirements.Trim();
        job.SalaryMin = r.SalaryMin;
        job.SalaryMax = r.SalaryMax;
        job.Currency = r.Currency.Trim().ToUpperInvariant();
        job.JobType = r.JobType;
        job.WorkMode = r.WorkMode;
        job.ExperienceLevel = r.ExperienceLevel;
        job.Category = r.Category;
        job.MinYears = r.MinYears;
        job.MaxYears = r.MaxYears;
        job.City = r.City.Trim();
        job.Country = r.Country.Trim();
        job.IsUrgent = r.IsUrgent;
        // the job expires at the end of the chosen day
        job.ExpiresAt = r.ExpiresAt.ToDateTime(new TimeOnly(23, 59, 59), DateTimeKind.Utc);
        job.CompanyName = r.CompanyName.Trim();
        job.Status = r.Status;
    }
}