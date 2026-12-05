using JobTrack.DependencyInjection.Jobs;
using JobTrack.DTO.Common;
using JobTrack.DTO.Jobs;
using JobTrack.Helper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JobTrack.Controllers;

[ApiController]
[Authorize]
[Route("api/saved")]
public class SavedJobController : ControllerBase
{
    private readonly IJobService _jobs;

    public SavedJobController(IJobService jobs)
    {
        _jobs = jobs;
    }

    [HttpGet("saved-jobs")]
    public async Task<ActionResult<PagedResult<JobListItemDto>>> GetSavedJobs([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        => Ok(await _jobs.GetSavedAsync(User.GetUserId(), page, pageSize));

    [HttpPost("save-job/{jobId:int}")]
    public async Task<IActionResult> SaveJob(int jobId)
    {
        await _jobs.SaveAsync(User.GetUserId(), jobId);
        return NoContent();
    }

    [HttpDelete("delete-saved-job/{jobId:int}")]
    public async Task<IActionResult> UnsaveJob(int jobId)
    {
        await _jobs.UnsaveAsync(User.GetUserId(), jobId);
        return NoContent();
    }
}