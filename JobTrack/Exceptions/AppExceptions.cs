namespace JobTrack.Exceptions;

public abstract class AppException : Exception
{
    public string Code { get; }

    protected AppException(string code, string? message = null) : base(message ?? code)
    {
        Code = code;
    }
}

public class NotFoundException : AppException
{
    public NotFoundException(string code, string? message = null) : base(code, message) { }
}

public class ForbiddenException : AppException
{
    public ForbiddenException(string code, string? message = null) : base(code, message) { }
}

public class BadRequestException : AppException
{
    public BadRequestException(string code, string? message = null) : base(code, message) { }
}
public class UnauthorizedException : AppException
{
    public UnauthorizedException(string code, string? message = null) : base(code, message) { }
}

public class ValidationFailedException : AppException
{
    public Dictionary<string, string[]> Errors { get; }

    public ValidationFailedException(Dictionary<string, string[]> errors)
        : base("VALIDATION_ERROR", "One or more validation errors occurred.")
    {
        Errors = errors;
    }
}