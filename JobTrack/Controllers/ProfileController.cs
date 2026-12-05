using JobTrack.DependencyInjection.Analytics;
using JobTrack.DependencyInjection.Users;
using JobTrack.DTO.Analytics;
using JobTrack.DTO.Auth;
using JobTrack.DTO.Users;
using JobTrack.Helper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JobTrack.Controllers;

[ApiController]
[Authorize]
[Route("api/profile")]
public class ProfileController : ControllerBase
{
    private readonly IUserService _users;
    private readonly IAnalyticsService _analytics;

    public ProfileController(IUserService users, IAnalyticsService analytics)
    {
        _users = users;
        _analytics = analytics;
    }

    [HttpGet("get-my-profile")]
    public async Task<ActionResult<ProfileResponse>> GetMyProfile()
        => Ok(await _users.GetProfileAsync(User.GetUserId()));

    [HttpPut("update-my-profile")]
    public async Task<ActionResult<ProfileResponse>> UpdateMyProfile(UpdateProfileRequest request)
        => Ok(await _users.UpdateProfileAsync(User.GetUserId(), request));

    [HttpPut("change-password")]
    public async Task<ActionResult<MessageResponse>> ChangeMyPassword(ChangePasswordRequest request)
        => Ok(await _users.ChangePasswordAsync(User.GetUserId(), request));

    [HttpDelete("delete-my-account")]
    public async Task<IActionResult> DeleteMyAccount()
    {
        await _users.DeleteUserAsync(User.GetUserId());
        return NoContent();
    }

    [HttpGet("analytics")]
    public async Task<ActionResult<ProfileAnalyticsResponse>> GetMyAnalytics()
        => Ok(await _analytics.GetProfileAnalyticsAsync(User.GetUserId()));
}