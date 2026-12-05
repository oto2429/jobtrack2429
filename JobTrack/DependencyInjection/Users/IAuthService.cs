using JobTrack.DTO.Auth;

namespace JobTrack.DependencyInjection.Users;

public interface IAuthService
{
    Task<MessageResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<AuthResponse> ConfirmEmailAsync(ConfirmEmailRequest request);
}