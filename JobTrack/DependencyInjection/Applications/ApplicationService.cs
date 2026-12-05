using FluentValidation;
using JobTrack.Data;
using JobTrack.DependencyInjection.Files;
using JobTrack.DTO.Applications;
using JobTrack.DTO.Common;
using JobTrack.Enums;
using JobTrack.Exceptions;
using JobTrack.Helper;
using JobTrack.Models;
using JobTrack.Validators;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.DependencyInjection.Applications;

public class ApplicationService : IApplicationService
{
    private readonly DataContext _db;
    private readonly IFileService _files;
    private readonly IValidator<ApplyRequest> _applyValidator;

    public ApplicationService(DataContext db, IFileService files, IValidator<ApplyRequest> applyValidator)
    {
        _db = db;
        _files = files;
        _applyValidator = applyValidator;
    }

    // ---------- apply ----------

    public async Task<ApplicationDto> ApplyAsync(int userId, int jobId, ApplyRequest request)
    {
        await _db.EnsureEmailConfirmedAsync(userId);
        await _applyValidator.ValidateOrThrowAsync(request);

        var job = await _db.Jobs.AsNoTracking()
            .Where(j => j.Id == jobId)
            .Select(j => new { j.Status, j.ExpiresAt, j.PostedByUserId })
            .FirstOrDefaultAsync();

        if (job is null)
            throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");

        if (job.PostedByUserId == userId)
            throw new BadRequestException("CANNOT_APPLY_OWN_JOB", "You cannot apply to your own job.");

        if (job.Status == JobStatus.Draft) // drafts are invisible to other people
            throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");

        if (job.Status != JobStatus.Active || job.ExpiresAt <= DateTime.UtcNow)
            throw new BadRequestException("JOB_NOT_ACCEPTING_APPLICATIONS", "This job is closed or expired.");

        if (await _db.JobApplications.AnyAsync(a => a.JobId == jobId && a.UserId == userId))
            throw new BadRequestException("ALREADY_APPLIED", "You have already applied to this job.");

        // the CV file is optional
        string? cvPath = null;
        if (request.Cv is not null)
            cvPath = await _files.SaveCvAsync(request.Cv);

        var application = new JobApplication
        {
            JobId = jobId,
            UserId = userId,
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = request.Email.Trim().ToLowerInvariant(),
            Phone = request.Phone.Trim(),
            YearsOfExperience = request.YearsOfExperience,
            Motivation = request.Motivation.Trim(),
            CvFilePath = cvPath,
            AppliedAt = DateTime.UtcNow
        };

        _db.JobApplications.Add(application);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // the file must not stay on the disk if the database did not accept the application
            _files.DeleteCv(cvPath);

            // two requests at the same moment: the unique index (JobId + UserId) stopped the second one
            if (await _db.JobApplications.AnyAsync(a => a.JobId == jobId && a.UserId == userId))
                throw new BadRequestException("ALREADY_APPLIED", "You have already applied to this job.");

            throw;
        }

        return await GetDtoAsync(application.Id);
    }

    // ---------- lists ----------

    public async Task<PagedResult<ApplicationDto>> GetMyApplicationsAsync(int userId, int page, int pageSize)
    {
        var query = _db.JobApplications.AsNoTracking().Where(a => a.UserId == userId);
        return await ToPagedAsync(query, page, pageSize);
    }

    public async Task<PagedResult<ApplicationDto>> GetJobApplicationsAsync(int userId, int jobId, int page, int pageSize)
    {
        var ownerId = await _db.Jobs.Where(j => j.Id == jobId)
            .Select(j => (int?)j.PostedByUserId)
            .FirstOrDefaultAsync();

        if (ownerId is null)
            throw new NotFoundException("JOB_NOT_FOUND", "Job was not found.");

        if (ownerId != userId)
            throw new ForbiddenException("NOT_JOB_OWNER", "Only the author can view the applicants.");

        var query = _db.JobApplications.AsNoTracking().Where(a => a.JobId == jobId);
        return await ToPagedAsync(query, page, pageSize);
    }


    public async Task<CvDownload> GetCvAsync(int userId, int applicationId)
    {
        var application = await FindApplicationAsync(applicationId);
        var ownerId = await _db.Jobs.Where(j => j.Id == application.JobId)
            .Select(j => j.PostedByUserId)
            .FirstAsync();

        if (application.UserId != userId && ownerId != userId)
            throw new ForbiddenException("CV_ACCESS_DENIED", "You do not have access to this CV.");

        if (string.IsNullOrWhiteSpace(application.CvFilePath))
            throw new NotFoundException("CV_NOT_ATTACHED", "This application has no CV file.");

        var path = _files.GetCvPhysicalPath(application.CvFilePath)
            ?? throw new NotFoundException("CV_FILE_NOT_FOUND", "The CV file was not found.");

        var extension = Path.GetExtension(path).ToLowerInvariant();
        var contentType = extension switch
        {
            ".pdf" => "application/pdf",
            ".doc" => "application/msword",
            ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            _ => "application/octet-stream"
        };

        return new CvDownload(path, $"cv-{application.Id}{extension}", contentType);
    }


    public async Task DeleteAsync(int userId, int applicationId)
    {
        var application = await FindApplicationAsync(applicationId);

        if (application.UserId != userId)
            throw new ForbiddenException("NOT_APPLICATION_OWNER", "You can cancel only your own applications.");

        var cvPath = application.CvFilePath;

        _db.JobApplications.Remove(application);
        await _db.SaveChangesAsync();

        _files.DeleteCv(cvPath);
    }


    private async Task<JobApplication> FindApplicationAsync(int id)
    {
        return await _db.JobApplications.FindAsync(id)
            ?? throw new NotFoundException("APPLICATION_NOT_FOUND", "Application was not found.");
    }

    private async Task<PagedResult<ApplicationDto>> ToPagedAsync(IQueryable<JobApplication> filtered, int page, int pageSize)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var total = await filtered.CountAsync();

        var items = await ProjectToDto(filtered)
            .OrderByDescending(a => a.AppliedAt)
            .ThenByDescending(a => a.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<ApplicationDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }

    private async Task<ApplicationDto> GetDtoAsync(int id)
    {
        var dto = await ProjectToDto(_db.JobApplications.AsNoTracking().Where(a => a.Id == id))
            .FirstOrDefaultAsync();

        return dto ?? throw new NotFoundException("APPLICATION_NOT_FOUND", "Application was not found.");
    }

    private IQueryable<ApplicationDto> ProjectToDto(IQueryable<JobApplication> applications)
    {
        return from a in applications
               join j in _db.Jobs.AsNoTracking() on a.JobId equals j.Id
               select new ApplicationDto
               {
                   Id = a.Id,
                   JobId = j.Id,
                   JobTitle = j.Title,
                   CompanyName = j.CompanyName,
                   JobStatus = j.Status,
                   ApplicantId = a.UserId,
                   FirstName = a.FirstName,
                   LastName = a.LastName,
                   Email = a.Email,
                   Phone = a.Phone,
                   YearsOfExperience = a.YearsOfExperience,
                   Motivation = a.Motivation,
                   HasCv = a.CvFilePath != null,
                   AppliedAt = a.AppliedAt
               };
    }
}