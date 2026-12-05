namespace JobTrack.DTO.Admin;

public class AdminUserListItemDto
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string? City { get; set; }
    public bool IsEmailConfirmed { get; set; }
    public DateTime CreatedAt { get; set; }
    public int JobsCount { get; set; }
    public int ApplicationsCount { get; set; }
}