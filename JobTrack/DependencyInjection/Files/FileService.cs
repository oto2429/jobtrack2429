using JobTrack.Exceptions;

namespace JobTrack.DependencyInjection.Files;

public class FileService : IFileService
{
    private static readonly string[] CvExtensions = { ".pdf", ".doc", ".docx" };
    private const long MaxCvBytes = 5 * 1024 * 1024; // 5 MB

    private readonly string _storageRoot; // private files, outside of any public path

    public FileService(IWebHostEnvironment env)
    {
        _storageRoot = Path.Combine(env.ContentRootPath, "Storage");
    }

    public async Task<string> SaveCvAsync(IFormFile file)
    {
        if (file is null || file.Length == 0)
            throw new BadRequestException("FILE_REQUIRED", "File is required.");

        if (file.Length > MaxCvBytes)
            throw new BadRequestException("FILE_TOO_LARGE", "CV must be at most 5 MB.");

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!CvExtensions.Contains(extension))
            throw new BadRequestException("INVALID_FILE_TYPE", "CV must be a .pdf, .doc or .docx file.");

        var directory = Path.Combine(_storageRoot, "cvs");
        Directory.CreateDirectory(directory);

        // we generate the file name ourselves, the user's file name is never trusted
        var fileName = $"{Guid.NewGuid()}{extension}";
        await using (var stream = File.Create(Path.Combine(directory, fileName)))
        {
            await file.CopyToAsync(stream);
        }

        return $"cvs/{fileName}";
    }

    public string? GetCvPhysicalPath(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath)) return null;

        // only the file name is used, a path from outside is never trusted
        var path = Path.Combine(_storageRoot, "cvs", Path.GetFileName(relativePath));
        return File.Exists(path) ? path : null;
    }

    public void DeleteCv(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath)) return;

        try
        {
            var path = Path.Combine(_storageRoot, "cvs", Path.GetFileName(relativePath));
            if (File.Exists(path)) File.Delete(path);
        }
        catch (IOException)
        {
            // a file problem must not break the request
        }
    }
}