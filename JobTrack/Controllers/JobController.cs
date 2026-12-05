using JobTrack.DependencyInjection.Jobs;
using JobTrack.DTO.Common;
using JobTrack.DTO.Jobs;
using JobTrack.Helper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JobTrack.Controllers;

[ApiController]
[Route("api/jobs")]
public class JobController : ControllerBase
{
    private readonly IJobService _jobs;

    public JobController(IJobService jobs)
    {
        _jobs = jobs;
    }

    [HttpGet("all")]
    public async Task<ActionResult<PagedResult<JobListItemDto>>> GetJobs([FromQuery] JobFilterRequest filter)
        => Ok(await _jobs.GetJobsAsync(filter, User.TryGetUserId()));

    [HttpGet("jobById/{id:int}")]
    public async Task<ActionResult<JobDetailsDto>> GetJobById(int id)
        => Ok(await _jobs.GetByIdAsync(id, User.TryGetUserId()));

    [Authorize]
    [HttpGet("myjobs")]
    public async Task<ActionResult<PagedResult<JobListItemDto>>> GetMyJobs([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        => Ok(await _jobs.GetMyJobsAsync(User.GetUserId(), page, pageSize));

    [Authorize]
    [HttpPost("create")]
    public async Task<ActionResult<JobDetailsDto>> CreateJob(AddJobRequest request)
    {
        var created = await _jobs.AddAsync(User.GetUserId(), request);
        return CreatedAtAction(nameof(GetJobById), new { id = created.Id }, created);
    }

    [Authorize]
    [HttpPut("edit/{id:int}")]
    public async Task<ActionResult<JobDetailsDto>> EditJob(int id, EditJobRequest request)
        => Ok(await _jobs.EditAsync(User.GetUserId(), id, request));

    

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteJob(int id)
    {
        await _jobs.DeleteAsync(User.GetUserId(), User.IsInRole("Admin"), id);
        return NoContent();
    }

    [HttpGet("{id:int}/suggested")]
    public async Task<ActionResult<List<JobListItemDto>>> GetSuggestedJobs(int id, [FromQuery] int count = 4)
        => Ok(await _jobs.GetSuggestedAsync(id, User.TryGetUserId(), count));

    [HttpGet("filter-counts")]
    public async Task<ActionResult<FilterCountsDto>> GetFilterCounts()
        => Ok(await _jobs.GetFilterCountsAsync());
}