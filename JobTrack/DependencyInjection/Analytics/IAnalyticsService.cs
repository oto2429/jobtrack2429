using JobTrack.DTO.Analytics;

namespace JobTrack.DependencyInjection.Analytics;

public interface IAnalyticsService
{
    Task<ProfileAnalyticsResponse> GetProfileAnalyticsAsync(int userId);
}