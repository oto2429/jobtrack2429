using JobTrack.Enums;

namespace JobTrack.DTO.Auth;

public class RegisterRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
    public string ConfirmPassword { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
}

public class LoginRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}

public class ConfirmEmailRequest
{
    public string Email { get; set; } = "";
    public string Code { get; set; } = "";
}

public class AuthUserDto
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public UserRole Role { get; set; }
    public bool IsEmailConfirmed { get; set; }
}

public class AuthResponse
{
    public string AccessToken { get; set; } = "";
    public DateTime AccessTokenExpiresAt { get; set; }
    public AuthUserDto User { get; set; } = new();
}

public class MessageResponse
{
    public string Message { get; set; } = "";
}