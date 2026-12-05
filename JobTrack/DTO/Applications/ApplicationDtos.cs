using JobTrack.Enums;

namespace JobTrack.DTO.Applications;

public class ApplyRequest
{
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public int? YearsOfExperience { get; set; }
    public string Motivation { get; set; } = "";
    public IFormFile? Cv { get; set; }   // optional
}

public class ApplicationDto
{
    public int Id { get; set; }

    // job info (for "my applications")
    public int JobId { get; set; }
    public string JobTitle { get; set; } = "";
    public string CompanyName { get; set; } = "";
    public JobStatus JobStatus { get; set; }

    // what the applicant filled in
    public int ApplicantId { get; set; }
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public int? YearsOfExperience { get; set; }
    public string Motivation { get; set; } = "";

    public bool HasCv { get; set; }
    public DateTime AppliedAt { get; set; }

    // the real file path is never exposed, only the protected download endpoint
    public string? CvDownloadUrl => HasCv ? $"/api/applications/{Id}/cv" : null;
}

public record CvDownload(string PhysicalPath, string DownloadName, string ContentType);