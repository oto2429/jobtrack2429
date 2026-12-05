namespace JobTrack.DTO.Common;

public class ErrorResponse
{
    public string Code { get; set; } = "";
    public string Message { get; set; } = "";
    public Dictionary<string, string[]>? Errors { get; set; }
}