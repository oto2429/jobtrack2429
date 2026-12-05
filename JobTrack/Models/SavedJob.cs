namespace JobTrack.Models;

public class SavedJob
{
    public int UserId { get; set; }
    public int JobId { get; set; }
    public DateTime SavedAt { get; set; } = DateTime.UtcNow;
}