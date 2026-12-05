using JobTrack.DTO.Common;
using JobTrack.Exceptions;

namespace JobTrack.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleAsync(context, ex);
        }
    }

    private async Task HandleAsync(HttpContext context, Exception ex)
    {
        var (status, body) = ex switch
        {
            NotFoundException e => (404, new ErrorResponse { Code = e.Code, Message = e.Message }),
            ForbiddenException e => (403, new ErrorResponse { Code = e.Code, Message = e.Message }),
            BadRequestException e => (400, new ErrorResponse { Code = e.Code, Message = e.Message }),
            UnauthorizedException e => (401, new ErrorResponse { Code = e.Code, Message = e.Message }),
            ValidationFailedException e => (400, new ErrorResponse { Code = e.Code, Message = e.Message, Errors = e.Errors }),
            _ => (500, new ErrorResponse { Code = "SERVER_ERROR", Message = "An unexpected error occurred." })
        };

        if (status == 500)
            _logger.LogError(ex, "Unhandled exception");

        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(body);
    }
}