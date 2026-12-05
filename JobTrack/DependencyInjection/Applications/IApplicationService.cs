using JobTrack.DTO.Applications;
using JobTrack.DTO.Common;

namespace JobTrack.DependencyInjection.Applications;

public interface IApplicationService
{
    Task<ApplicationDto> ApplyAsync(int userId, int jobId, ApplyRequest request);
    Task<PagedResult<ApplicationDto>> GetMyApplicationsAsync(int userId, int page, int pageSize);
    Task<PagedResult<ApplicationDto>> GetJobApplicationsAsync(int userId, int jobId, int page, int pageSize);
    Task<CvDownload> GetCvAsync(int userId, int applicationId);
    Task DeleteAsync(int userId, int applicationId);
}