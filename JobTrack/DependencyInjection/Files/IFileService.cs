namespace JobTrack.DependencyInjection.Files;

public interface IFileService
{
    // private CV files (stored in Storage/cvs, never served directly)
    Task<string> SaveCvAsync(IFormFile file);            // returns "cvs/<guid>.pdf"
    string? GetCvPhysicalPath(string? relativePath);     // null if there is no such file
    void DeleteCv(string? relativePath);
}