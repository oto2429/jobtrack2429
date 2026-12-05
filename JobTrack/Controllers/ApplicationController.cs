using JobTrack.DependencyInjection.Applications;
using JobTrack.DTO.Applications;
using JobTrack.DTO.Common;
using JobTrack.Helper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JobTrack.Controllers;

[ApiController]
[Authorize]
public class ApplicationController : ControllerBase
{
    private readonly IApplicationService _applications;

    public ApplicationController(IApplicationService applications)
    {
        _applications = applications;
    }

    [HttpPost("api/jobs/{id:int}/send-application")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<ApplicationDto>> ApplyToJob(int id, [FromForm] ApplyRequest request)
        => Ok(await _applications.ApplyAsync(User.GetUserId(), id, request));

    [HttpGet("api/applications/my-applications")]
    public async Task<ActionResult<PagedResult<ApplicationDto>>> GetMyApplications([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        => Ok(await _applications.GetMyApplicationsAsync(User.GetUserId(), page, pageSize));

    [HttpGet("api/jobs/{id:int}/get-applications-by-id")]
    public async Task<ActionResult<PagedResult<ApplicationDto>>> GetApplicationsForMyJob(int id, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        => Ok(await _applications.GetJobApplicationsAsync(User.GetUserId(), id, page, pageSize));

    [HttpGet("api/applications/{id:int}/get-cv-by-id")]
    public async Task<IActionResult> DownloadApplicationCv(int id)
    {
        var cv = await _applications.GetCvAsync(User.GetUserId(), id);
        return PhysicalFile(cv.PhysicalPath, cv.ContentType, cv.DownloadName);
    }

    [HttpDelete("api/applications/{id:int}/delete-application")]
    public async Task<IActionResult> CancelApplication(int id)
    {
        await _applications.DeleteAsync(User.GetUserId(), id);
        return NoContent();
    }
}