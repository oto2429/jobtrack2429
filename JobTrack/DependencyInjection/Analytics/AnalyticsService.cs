using JobTrack.Data;
using JobTrack.DTO.Analytics;
using JobTrack.Enums;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.DependencyInjection.Analytics;

public class AnalyticsService : IAnalyticsService
{
    private readonly DataContext _db;

    public AnalyticsService(DataContext db)
    {
        _db = db;
    }

    public async Task<ProfileAnalyticsResponse> GetProfileAnalyticsAsync(int userId)
    {
        return new ProfileAnalyticsResponse
        {
            EmployerStats = await GetEmployerStatsAsync(userId),
            CandidateStats = await GetCandidateStatsAsync(userId)
        };
    }


    private async Task<EmployerStatsDto> GetEmployerStatsAsync(int userId)
    {
        var now = DateTime.UtcNow;
        var jobs = _db.Jobs.AsNoTracking().Where(j => j.PostedByUserId == userId);

        var total = await jobs.CountAsync();
        var active = await jobs.CountAsync(j => j.Status == JobStatus.Active && j.ExpiresAt > now);
        var expired = await jobs.CountAsync(j => j.Status == JobStatus.Active && j.ExpiresAt <= now);
        var closed = await jobs.CountAsync(j => j.Status == JobStatus.Closed);
        var draft = await jobs.CountAsync(j => j.Status == JobStatus.Draft);
        var views = await jobs.SumAsync(j => (int?)j.ViewsCount) ?? 0;

        var applications = await _db.JobApplications.AsNoTracking()
            .CountAsync(a => _db.Jobs.Any(j => j.Id == a.JobId && j.PostedByUserId == userId));

 
        var top = await jobs
            .Select(j => new { j.Id, j.Title, Count = _db.JobApplications.Count(a => a.JobId == j.Id) })
            .Where(x => x.Count > 0)
            .OrderByDescending(x => x.Count)
            .ThenBy(x => x.Id)
            .Take(5)
            .ToListAsync();

        return new EmployerStatsDto
        {
            TotalJobs = total,
            ActiveJobs = active,
            ExpiredJobs = expired,
            ClosedJobs = closed,
            DraftJobs = draft,
            TotalViews = views,
            TotalApplications = applications,
            TopJobs = top.Select(x => new TopJobDto { Id = x.Id, Title = x.Title, ApplicationsCount = x.Count }).ToList()
        };
    }



    private async Task<CandidateStatsDto> GetCandidateStatsAsync(int userId)
    {
        return new CandidateStatsDto
        {
            TotalApplications = await _db.JobApplications.CountAsync(a => a.UserId == userId),
            SavedJobsCount = await _db.SavedJobs.CountAsync(s => s.UserId == userId)
        };
    }
}