using System.Net;
using System.Security.Cryptography;
using System.Text;
using FluentValidation;
using JobTrack.Data;
using JobTrack.DependencyInjection.JWT;
using JobTrack.DependencyInjection.SMTP;
using JobTrack.DTO.Auth;
using JobTrack.Enums;
using JobTrack.Exceptions;
using JobTrack.Models;
using JobTrack.Validators;
using Microsoft.EntityFrameworkCore;
using JobTrack.Helper;

namespace JobTrack.DependencyInjection.Users;

public class AuthService : IAuthService
{
    private const int CodeLifetimeMinutes = 15;   // how long a confirmation code is valid
    private const int MaxCodeAttempts = 5;        // wrong attempts allowed per code
    private const int ResendCooldownSeconds = 60; // minimum time between two codes

    private readonly DataContext _db;
    private readonly IJwtService _jwt;
    private readonly IEmailService _email;
    private readonly ILogger<AuthService> _logger;
    private readonly IValidator<RegisterRequest> _registerValidator;
    private readonly IValidator<LoginRequest> _loginValidator;
    private readonly IValidator<ConfirmEmailRequest> _confirmValidator;

    public AuthService(
        DataContext db,
        IJwtService jwt,
        IEmailService email,
        ILogger<AuthService> logger,
        IValidator<RegisterRequest> registerValidator,
        IValidator<LoginRequest> loginValidator,
        IValidator<ConfirmEmailRequest> confirmValidator)
    {
        _db = db;
        _jwt = jwt;
        _email = email;
        _logger = logger;
        _registerValidator = registerValidator;
        _loginValidator = loginValidator;
        _confirmValidator = confirmValidator;
    }

    // registration does NOT log the user in: the email must be confirmed first
    public async Task<MessageResponse> RegisterAsync(RegisterRequest request)
    {
        await _registerValidator.ValidateOrThrowAsync(request);

        var user = new User
        {
            Email = request.Email.Trim().ToLowerInvariant(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = UserRole.User, // registration always creates a regular user
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            IsEmailConfirmed = false,
            CreatedAt = DateTime.UtcNow
        };
        SetEmailConfirmationCode(user);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        await TrySendConfirmationEmailAsync(user);

        return new MessageResponse
        {
            Message = "Registration successful. A verification code has been sent to your email."
        };
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        await _loginValidator.ValidateOrThrowAsync(request);

        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedException("INVALID_CREDENTIALS", "Invalid email or password.");

        // no token without a confirmed email; a fresh code is sent (not more often than once per minute)
        if (!user.IsEmailConfirmed)
        {
            await SendNewCodeIfAllowedAsync(user);
            throw new ForbiddenException("EMAIL_NOT_CONFIRMED",
                "Please confirm your email address. A verification code has been sent to your email.");
        }

        return BuildResponse(user);
    }

    // confirming the email logs the user in: the correct code is the proof of the email ownership
    public async Task<AuthResponse> ConfirmEmailAsync(ConfirmEmailRequest request)
    {
        request.Email = (request.Email ?? "").Trim().ToLowerInvariant();
        request.Code = (request.Code ?? "").Trim();
        await _confirmValidator.ValidateOrThrowAsync(request);

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == request.Email)
            ?? throw new BadRequestException("INVALID_CODE", "The code is incorrect.");

        if (user.IsEmailConfirmed)
            throw new BadRequestException("EMAIL_ALREADY_CONFIRMED", "Email is already confirmed. You can log in.");

        if (user.EmailConfirmationToken is null || user.EmailTokenExpiry is null || user.EmailTokenExpiry < DateTime.UtcNow)
            throw new BadRequestException("CODE_EXPIRED", "The code has expired. Log in to receive a new one.");

        if (user.EmailConfirmationAttempts >= MaxCodeAttempts)
            throw new BadRequestException("TOO_MANY_ATTEMPTS", "Too many wrong attempts. Log in to receive a new code.");

        if (!CodesMatch(user.EmailConfirmationToken, request.Code))
        {
            user.EmailConfirmationAttempts++;
            await _db.SaveChangesAsync();

            var left = MaxCodeAttempts - user.EmailConfirmationAttempts;
            throw new BadRequestException("INVALID_CODE", left > 0
                ? $"The code is incorrect. {left} attempt(s) left."
                : "The code is incorrect. No attempts left, log in to receive a new code.");
        }

        user.IsEmailConfirmed = true;
        user.EmailConfirmationToken = null;
        user.EmailTokenExpiry = null;
        user.EmailConfirmationAttempts = 0;
        await _db.SaveChangesAsync();

        return BuildResponse(user);
    }

    // ---------- helpers ----------

    // 6-digit code from a cryptographically secure generator, e.g. "048213"
    private static string GenerateCode() => RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    private static void SetEmailConfirmationCode(User user)
    {
        user.EmailConfirmationToken = GenerateCode();
        user.EmailTokenExpiry = DateTime.UtcNow.AddMinutes(CodeLifetimeMinutes);
        user.EmailConfirmationAttempts = 0;
    }

    // constant-time comparison, so the response time reveals nothing about the code
    private static bool CodesMatch(string stored, string provided)
        => CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(stored), Encoding.UTF8.GetBytes(provided));

    private async Task SendNewCodeIfAllowedAsync(User user)
    {
        // the time the current code was sent = its expiry minus its lifetime
        if (user.EmailTokenExpiry is { } expiry)
        {
            var sentAt = expiry.AddMinutes(-CodeLifetimeMinutes);
            if (DateTime.UtcNow - sentAt < TimeSpan.FromSeconds(ResendCooldownSeconds))
                return;
        }

        SetEmailConfirmationCode(user); // the new code replaces the old one and resets the attempts
        await _db.SaveChangesAsync();
        await TrySendConfirmationEmailAsync(user);
    }

    private async Task TrySendConfirmationEmailAsync(User user)
    {
        var (html, text) = EmailTemplates.VerificationCode(user.FirstName, user.EmailConfirmationToken!, CodeLifetimeMinutes);

        try  
        {
            await _email.SendAsync(user.Email, $"{user.FirstName} {user.LastName}",
                $"{user.EmailConfirmationToken} is your JobTrack verification code", html, text);
        }
        catch (Exception ex)
        {
            // the request must not fail because of the mail server
            _logger.LogWarning(ex, "Could not send the confirmation code to {Email}", user.Email);
        }
    }

    private AuthResponse BuildResponse(User user)
    {
        var (accessToken, expiresAt) = _jwt.CreateAccessToken(user);

        return new AuthResponse
        {
            AccessToken = accessToken,
            AccessTokenExpiresAt = expiresAt,
            User = new AuthUserDto
            {
                Id = user.Id,
                Email = user.Email,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Role = user.Role,
                IsEmailConfirmed = user.IsEmailConfirmed
            }
        };
    }
}