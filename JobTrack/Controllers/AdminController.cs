using JobTrack.DependencyInjection.Users;
using JobTrack.DTO.Admin;
using JobTrack.DTO.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JobTrack.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly IUserService _users;

    public AdminController(IUserService users)
    {
        _users = users;
    }

    [HttpGet("AllUsers")]
    public async Task<ActionResult<PagedResult<AdminUserListItemDto>>> GetUsersList(
        [FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        => Ok(await _users.GetUsersForAdminAsync(search, page, pageSize));

    [HttpDelete("DeleteUserById/{id:int}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        await _users.DeleteUserAsync(id);
        return NoContent();
    }
}