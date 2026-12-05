using JobTrack.DTO.Common;
using JobTrack.DTO.Jobs;

namespace JobTrack.DependencyInjection.Jobs;

public interface IJobService
{
    Task<PagedResult<JobListItemDto>> GetJobsAsync(JobFilterRequest filter, int? userId);
    Task<JobDetailsDto> GetByIdAsync(int id, int? userId);
    Task<PagedResult<JobListItemDto>> GetMyJobsAsync(int userId, int page, int pageSize);
    Task<JobDetailsDto> AddAsync(int userId, AddJobRequest request);
    Task<JobDetailsDto> EditAsync(int userId, int id, EditJobRequest request);
    Task DeleteAsync(int userId, bool isAdmin, int id);

    Task<List<JobListItemDto>> GetSuggestedAsync(int id, int? userId, int count);
    Task<FilterCountsDto> GetFilterCountsAsync();

    Task<PagedResult<JobListItemDto>> GetSavedAsync(int userId, int page, int pageSize);
    Task SaveAsync(int userId, int jobId);
    Task UnsaveAsync(int userId, int jobId);
}