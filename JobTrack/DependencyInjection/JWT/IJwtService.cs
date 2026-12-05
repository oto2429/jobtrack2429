using JobTrack.Models;

namespace JobTrack.DependencyInjection.JWT;

public interface IJwtService
{
    (string Token, DateTime ExpiresAt) CreateAccessToken(User user);
}