using FluentValidation;
using JobTrack.Data;
using JobTrack.DependencyInjection.Files;
using JobTrack.DTO.Common;
using JobTrack.DTO.Jobs;
using JobTrack.Enums;
using JobTrack.Exceptions;
using JobTrack.Helper;
using JobTrack.Models;
using JobTrack.Validators;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.DependencyInjection.Jobs;

public class JobService : IJobService
{
    private readonly DataContext _db;
    private readonly IFileService _files;
    private readonly IValidator<AddJobRequest> _addValidator;
    private readonly IValidator<EditJobRequest> _editValidator;
    private readonly IValidator<JobFilterRequest> _filterValidator;

    public JobService(
        DataContext db,
        IFileService files,
        IValidator<AddJobRequest> addValidator,
        IValidator<EditJobRequest> editValidator,
        IValidator<JobFilterRequest> filterValidator)
    {
        _db = db;
        _files = files;
        _addValidator = addValidator;
        _editValidator = editValidator;
        _filterValidator = filterValidator;
    }


    public async Task<PagedResult<JobListItemDto>> GetJobsAsync(JobFilterRequest filter, int? userId)
    {
        await _filterValidator.ValidateOrThrowAsync(filter);

        var now = DateTime.UtcNow;

        // only active, not expired jobs are public
        var query = _db.Jobs.AsNoTracking()
            .Where(j => j.Status == JobStatus.Active && j.ExpiresAt > now);

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim();
            query = query.Where(j => j.Title.Contains(term) || j.CompanyName.Contains(term));
        }

        if (filter.SalaryMin.HasValue)
        {
            var min = filter.SalaryMin.Value;
            query = query.Where(j => (j.SalaryMax ?? j.SalaryMin) >= min);
        }

        if (filter.SalaryMax.HasValue)
        {
            var max = filter.SalaryMax.Value;
            query = query.Where(j => (j.SalaryMin ?? j.SalaryMax) <= max);
        }

        if (filter.JobTypes is { Count: > 0 })
        {
            var types = filter.JobTypes;
            query = query.Where(j => types.Contains(j.JobType));
        }

        if (filter.ExperienceLevels is { Count: > 0 })
        {
            var levels = filter.ExperienceLevels;
            query = query.Where(j => levels.Contains(j.ExperienceLevel));
        }

        if (filter.WorkModes is { Count: > 0 })
        {
            var modes = filter.WorkModes;
            query = query.Where(j => modes.Contains(j.WorkMode));
        }

        if (filter.Category.HasValue)
        {
            var category = filter.Category.Value;
            query = query.Where(j => j.Category == category);
        }

        if (!string.IsNullOrWhiteSpace(filter.City))
        {
            var city = filter.City.Trim();
            query = query.Where(j => j.City == city);
        }

        if (filter.IsUrgent.HasValue)
        {
            var urgent = filter.IsUrgent.Value;
            query = query.Where(j => j.IsUrgent == urgent);
        }

        query = (filter.SortBy ?? "newest").ToLowerInvariant() switch
        {
            "salary" => query
                .OrderByDescending(j => j.SalaryMax ?? j.SalaryMin ?? 0m)
                .ThenByDescending(j => j.PostedAt)
                .ThenByDescending(j => j.Id),
            "applicants" => query
                .OrderByDescending(j => _db.JobApplications.Count(a => a.JobId == j.Id))
                .ThenByDescending(j => j.PostedAt)
                .ThenByDescending(j => j.Id),
            _ => query
                .OrderByDescending(j => j.PostedAt)
                .ThenByDescending(j => j.Id)
        };

        return await ToPagedAsync(query, filter.Page, filter.PageSize, userId ?? 0);
    }

    // ---------- details ----------

    public async Task<JobDetailsDto> GetByIdAsync(int id, int? userId)
    {
        var dto = await GetDetailsAsync(id, userId ?? 0);

        // drafts, closed and expired jobs are visible only to their author
        var isPublic = dto.Status == JobStatus.Active && dto.ExpiresAt > DateTime.UtcNow;
        if (!isPublic && !dto.IsOwner)
            throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");

        // the author's own visits are not counted
        if (!dto.IsOwner)
        {
            await _db.Jobs.Where(j => j.Id == id)
                .ExecuteUpdateAsync(s => s.SetProperty(j => j.ViewsCount, j => j.ViewsCount + 1));
            dto.ViewsCount++;
        }

        return dto;
    }

    // ---------- my jobs ----------

    public async Task<PagedResult<JobListItemDto>> GetMyJobsAsync(int userId, int page, int pageSize)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        // the author sees all of their jobs: Draft, Active, Closed, expired
        var query = _db.Jobs.AsNoTracking()
            .Where(j => j.PostedByUserId == userId)
            .OrderByDescending(j => j.PostedAt)
            .ThenByDescending(j => j.Id);

        return await ToPagedAsync(query, page, pageSize, userId);
    }

    // ---------- add / edit / close / delete ----------

    public async Task<JobDetailsDto> AddAsync(int userId, AddJobRequest request)
    {
        await _db.EnsureEmailConfirmedAsync(userId);
        await _addValidator.ValidateOrThrowAsync(request);

        var job = new Job
        {
            PostedByUserId = userId,
            PostedAt = DateTime.UtcNow,
            ViewsCount = 0
        };
        job.ApplyRequest(request);

        _db.Jobs.Add(job);
        await _db.SaveChangesAsync();

        return await GetDetailsAsync(job.Id, userId);
    }

    public async Task<JobDetailsDto> EditAsync(int userId, int id, EditJobRequest request)
    {
        await _db.EnsureEmailConfirmedAsync(userId);
        await _editValidator.ValidateOrThrowAsync(request);

        var job = await FindJobAsync(id);
        if (job.PostedByUserId != userId)
            throw new ForbiddenException("NOT_JOB_OWNER", "Only the author can edit this job.");

        job.ApplyRequest(request);
        await _db.SaveChangesAsync();

        return await GetDetailsAsync(id, userId);
    }

    public async Task<JobDetailsDto> CloseAsync(int userId, int id)
    {
        await _db.EnsureEmailConfirmedAsync(userId);

        var job = await FindJobAsync(id);
        if (job.PostedByUserId != userId)
            throw new ForbiddenException("NOT_JOB_OWNER", "Only the author can close this job.");

        if (job.Status == JobStatus.Closed)
            throw new BadRequestException("JOB_ALREADY_CLOSED", "Job is already closed.");

        job.Status = JobStatus.Closed;
        await _db.SaveChangesAsync();

        return await GetDetailsAsync(id, userId);
    }

    public async Task DeleteAsync(int userId, bool isAdmin, int id)
    {
        await _db.EnsureEmailConfirmedAsync(userId);

        var job = await FindJobAsync(id);

        // the author or an Admin (Admin skips the ownership check)
        if (!isAdmin && job.PostedByUserId != userId)
            throw new ForbiddenException("NOT_JOB_OWNER", "Only the author or an admin can delete this job.");

        // CV file paths are collected before the database rows disappear
        // (the CV is optional, so applications without a file are skipped)
        var cvPaths = await _db.JobApplications
            .Where(a => a.JobId == id && a.CvFilePath != null)
            .Select(a => a.CvFilePath!)
            .ToListAsync();

        // applications and saved jobs are deleted by the database (cascade)
        _db.Jobs.Remove(job);
        await _db.SaveChangesAsync();

        // files are deleted only after the database was updated
        foreach (var path in cvPaths) _files.DeleteCv(path);
    }

    // ---------- suggested ----------

    public async Task<List<JobListItemDto>> GetSuggestedAsync(int id, int? userId, int count)
    {
        count = Math.Clamp(count, 1, 10);
        var uid = userId ?? 0;
        var now = DateTime.UtcNow;

        var source = await _db.Jobs.AsNoTracking()
            .Where(j => j.Id == id)
            .Select(j => new { j.Category, j.JobType, j.City, j.Status, j.ExpiresAt, j.PostedByUserId })
            .FirstOrDefaultAsync();

        // the same visibility rule as the details endpoint
        var isPublic = source is { Status: JobStatus.Active } && source.ExpiresAt > now;
        if (source is null || (!isPublic && source.PostedByUserId != uid))
            throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");

        var category = source.Category;
        var jobType = source.JobType;
        var city = source.City;

        // similar = same category, or same type in the same city; the closest matches come first
        var query = _db.Jobs.AsNoTracking()
            .Where(j => j.Id != id && j.Status == JobStatus.Active && j.ExpiresAt > now
                        && (j.Category == category || (j.JobType == jobType && j.City == city)))
            .OrderByDescending(j => (j.Category == category ? 2 : 0)
                                    + (j.City == city ? 1 : 0)
                                    + (j.JobType == jobType ? 1 : 0))
            .ThenByDescending(j => j.PostedAt)
            .ThenByDescending(j => j.Id)
            .Take(count);

        return await ProjectToListItem(query, uid).ToListAsync();
    }

    // ---------- filter counts ----------

    public async Task<FilterCountsDto> GetFilterCountsAsync()
    {
        var now = DateTime.UtcNow;

        // counts are calculated only over publicly visible jobs
        var publicJobs = _db.Jobs.AsNoTracking()
            .Where(j => j.Status == JobStatus.Active && j.ExpiresAt > now);

        var total = await publicJobs.CountAsync();
        var urgent = await publicJobs.CountAsync(j => j.IsUrgent);

        var byType = await publicJobs.GroupBy(j => j.JobType)
            .Select(g => new { Key = g.Key, Count = g.Count() }).ToListAsync();
        var byLevel = await publicJobs.GroupBy(j => j.ExperienceLevel)
            .Select(g => new { Key = g.Key, Count = g.Count() }).ToListAsync();
        var byMode = await publicJobs.GroupBy(j => j.WorkMode)
            .Select(g => new { Key = g.Key, Count = g.Count() }).ToListAsync();
        var byCategory = await publicJobs.GroupBy(j => j.Category)
            .Select(g => new { Key = g.Key, Count = g.Count() }).ToListAsync();

        // every enum value is returned, with 0 where there are no jobs
        return new FilterCountsDto
        {
            Total = total,
            UrgentCount = urgent,
            JobTypes = Enum.GetValues<JobType>()
                .ToDictionary(t => t.ToString(), t => byType.FirstOrDefault(x => x.Key == t)?.Count ?? 0),
            ExperienceLevels = Enum.GetValues<ExperienceLevel>()
                .ToDictionary(l => l.ToString(), l => byLevel.FirstOrDefault(x => x.Key == l)?.Count ?? 0),
            WorkModes = Enum.GetValues<WorkMode>()
                .ToDictionary(m => m.ToString(), m => byMode.FirstOrDefault(x => x.Key == m)?.Count ?? 0),
            Categories = Enum.GetValues<JobCategory>()
                .ToDictionary(c => c.ToString(), c => byCategory.FirstOrDefault(x => x.Key == c)?.Count ?? 0)
        };
    }

    // ---------- saved jobs ----------

    public async Task<PagedResult<JobListItemDto>> GetSavedAsync(int userId, int page, int pageSize)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        // closed and expired jobs stay in the list (the Status field tells Angular),
        // but other people's drafts are never shown
        var query = from s in _db.SavedJobs.AsNoTracking()
                    join j in _db.Jobs.AsNoTracking() on s.JobId equals j.Id
                    where s.UserId == userId
                          && (j.Status != JobStatus.Draft || j.PostedByUserId == userId)
                    orderby s.SavedAt descending, j.Id descending
                    select j;

        return await ToPagedAsync(query, page, pageSize, userId);
    }

    public async Task SaveAsync(int userId, int jobId)
    {
        var now = DateTime.UtcNow;

        var job = await _db.Jobs.AsNoTracking()
            .Where(j => j.Id == jobId)
            .Select(j => new { j.Status, j.ExpiresAt, j.PostedByUserId })
            .FirstOrDefaultAsync();

        var isPublic = job is { Status: JobStatus.Active } && job.ExpiresAt > now;
        if (job is null || (!isPublic && job.PostedByUserId != userId))
            throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");

        // saving twice is not an error
        if (await _db.SavedJobs.AnyAsync(s => s.UserId == userId && s.JobId == jobId))
            return;

        _db.SavedJobs.Add(new SavedJob { UserId = userId, JobId = jobId, SavedAt = now });

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // a double click can insert the same key twice at the same moment: ignore it
        }
    }

    public async Task UnsaveAsync(int userId, int jobId)
    {
        // removing something that is not saved is not an error either
        await _db.SavedJobs
            .Where(s => s.UserId == userId && s.JobId == jobId)
            .ExecuteDeleteAsync();
    }

    // ---------- helpers ----------

    private async Task<Job> FindJobAsync(int id)
    {
        return await _db.Jobs.FindAsync(id)
            ?? throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");
    }

    private async Task<PagedResult<JobListItemDto>> ToPagedAsync(IQueryable<Job> query, int page, int pageSize, int uid)
    {
        var total = await query.CountAsync();

        var items = await ProjectToListItem(query.Skip((page - 1) * pageSize).Take(pageSize), uid)
            .ToListAsync();

        return new PagedResult<JobListItemDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }

    // uid = 0 means an anonymous visitor (no user has Id 0)
    private IQueryable<JobListItemDto> ProjectToListItem(IQueryable<Job> query, int uid)
    {
        return query.Select(j => new JobListItemDto
        {
            Id = j.Id,
            Title = j.Title,
            CompanyName = j.CompanyName,
            JobType = j.JobType,
            WorkMode = j.WorkMode,
            ExperienceLevel = j.ExperienceLevel,
            Category = j.Category,
            MinYears = j.MinYears,
            MaxYears = j.MaxYears,
            City = j.City,
            Country = j.Country,
            PostedAt = j.PostedAt,
            SalaryMin = j.SalaryMin,
            SalaryMax = j.SalaryMax,
            Currency = j.Currency,
            IsUrgent = j.IsUrgent,
            Status = j.Status,
            ApplicantsCount = _db.JobApplications.Count(a => a.JobId == j.Id),
            IsSaved = _db.SavedJobs.Any(s => s.JobId == j.Id && s.UserId == uid)
        });
    }

    private async Task<JobDetailsDto> GetDetailsAsync(int id, int uid)
    {
        var dto = await _db.Jobs.AsNoTracking()
            .Where(j => j.Id == id)
            .Select(j => new JobDetailsDto
            {
                Id = j.Id,
                Title = j.Title,
                Description = j.Description,
                Requirements = j.Requirements,
                SalaryMin = j.SalaryMin,
                SalaryMax = j.SalaryMax,
                Currency = j.Currency,
                JobType = j.JobType,
                WorkMode = j.WorkMode,
                ExperienceLevel = j.ExperienceLevel,
                Category = j.Category,
                MinYears = j.MinYears,
                MaxYears = j.MaxYears,
                City = j.City,
                Country = j.Country,
                IsUrgent = j.IsUrgent,
                Status = j.Status,
                PostedAt = j.PostedAt,
                ExpiresAt = j.ExpiresAt,
                ViewsCount = j.ViewsCount,
                CompanyName = j.CompanyName,
                PostedByUserId = j.PostedByUserId,
                PostedByName = j.PostedByUser.FirstName + " " + j.PostedByUser.LastName,
                ApplicantsCount = _db.JobApplications.Count(a => a.JobId == j.Id),
                IsSaved = _db.SavedJobs.Any(s => s.JobId == j.Id && s.UserId == uid),
                HasApplied = _db.JobApplications.Any(a => a.JobId == j.Id && a.UserId == uid),
                IsOwner = j.PostedByUserId == uid
            })
            .FirstOrDefaultAsync();

        return dto ?? throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");
    }
}