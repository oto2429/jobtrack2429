using System.Text.Json;
using System.Text.Json.Serialization;
using JobTrack.Data;
using JobTrack.Enums;
using JobTrack.Models;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.Seed;

public static class DbSeeder
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static async Task SeedAsync(DataContext db, IConfiguration config, string contentRoot, ILogger logger)
    {
        await SeedAdminAsync(db, config, logger);

        if (config.GetValue<bool>("Seed:DemoData"))
            await SeedDemoDataAsync(db, config, contentRoot, logger);
    }

    private static async Task<List<T>> ReadAsync<T>(string contentRoot, string fileName)
    {
        var path = Path.Combine(contentRoot, "Seed", "Data", fileName);
        var json = await File.ReadAllTextAsync(path);
        return JsonSerializer.Deserialize<List<T>>(json, JsonOptions) ?? new List<T>();
    }

    private static async Task SeedAdminAsync(DataContext db, IConfiguration config, ILogger logger)
    {
        if (await db.Users.AnyAsync(u => u.Role == UserRole.Admin)) return;

        var email = config["Seed:Admin:Email"];
        var password = config["Seed:Admin:Password"];

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("Admin was not created: Seed:Admin:Email / Seed:Admin:Password are not configured.");
            return;
        }

        db.Users.Add(new User
        {
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = UserRole.Admin,
            FirstName = "System",
            LastName = "Admin",
            IsEmailConfirmed = true,
            CreatedAt = DateTime.UtcNow
        });
        await db.SaveChangesAsync();
    }

    private static async Task SeedDemoDataAsync(DataContext db, IConfiguration config, string contentRoot, ILogger logger)
    {
        // Demo data is written only into an empty database (no regular users and no jobs)
        if (await db.Users.AnyAsync(u => u.Role == UserRole.User) || await db.Jobs.AnyAsync())
            return;

        var seedUsers = await ReadAsync<SeedUser>(contentRoot, "users.json");
        var seedJobs = await ReadAsync<SeedJob>(contentRoot, "jobs.json");
        var seedApps = await ReadAsync<SeedApplication>(contentRoot, "applications.json");
        var seedSaved = await ReadAsync<SeedSavedJob>(contentRoot, "saved-jobs.json");

        var now = DateTime.UtcNow;
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(config["Seed:DemoUserPassword"] ?? "Test1234!");

        await using var tx = await db.Database.BeginTransactionAsync();

        // Users
        var users = seedUsers.Select(s => new User
        {
            Email = s.Email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            Role = UserRole.User,
            FirstName = s.FirstName,
            LastName = s.LastName,
            Phone = s.Phone,
            City = s.City,
            Headline = s.Headline,
            About = s.About,
            IsEmailConfirmed = s.IsEmailConfirmed,
            CreatedAt = now
        }).ToList();
        db.Users.AddRange(users);
        await db.SaveChangesAsync();

        var userByEmail = users.ToDictionary(u => u.Email);

        // Jobs (the author is found by email)
        var jobByRef = new Dictionary<string, Job>();
        foreach (var s in seedJobs)
        {
            jobByRef[s.Ref] = new Job
            {
                Title = s.Title,
                Description = s.Description,
                Requirements = s.Requirements,
                SalaryMin = s.SalaryMin,
                SalaryMax = s.SalaryMax,
                Currency = s.Currency,
                JobType = s.JobType,
                WorkMode = s.WorkMode,
                ExperienceLevel = s.ExperienceLevel,
                Category = s.Category,
                MinYears = s.MinYears,
                MaxYears = s.MaxYears,
                City = s.City,
                Country = s.Country,
                IsUrgent = s.IsUrgent,
                Status = s.Status,
                PostedAt = now.AddDays(-s.PostedDaysAgo),
                ExpiresAt = now.AddDays(s.ExpiresInDays),
                ViewsCount = s.ViewsCount,
                CompanyName = s.CompanyName,
                PostedByUserId = userByEmail[s.PostedBy.Trim().ToLowerInvariant()].Id
            };
        }
        db.Jobs.AddRange(jobByRef.Values);
        await db.SaveChangesAsync();

        // Applications (the CV is optional: only applications with HasCv get their own copy of the sample CV)
        var cvDir = Path.Combine(contentRoot, "Storage", "cvs");
        Directory.CreateDirectory(cvDir);
        var sampleCv = Path.Combine(contentRoot, "Seed", "Files", "sample-cv.pdf");
        if (!File.Exists(sampleCv))
            logger.LogWarning("Seed/Files/sample-cv.pdf was not found, placeholder files will be used instead.");

        foreach (var s in seedApps)
        {
            string? cvPath = null;
            if (s.HasCv)
            {
                var fileName = $"{Guid.NewGuid()}.pdf";
                var target = Path.Combine(cvDir, fileName);
                if (File.Exists(sampleCv))
                    File.Copy(sampleCv, target);
                else
                    await File.WriteAllTextAsync(target, "Sample CV placeholder");
                cvPath = $"cvs/{fileName}";
            }

            db.JobApplications.Add(new JobApplication
            {
                JobId = jobByRef[s.JobRef].Id,
                UserId = userByEmail[s.ApplicantEmail.Trim().ToLowerInvariant()].Id,
                FirstName = s.FirstName,
                LastName = s.LastName,
                Email = s.ApplicantEmail.Trim().ToLowerInvariant(),
                Phone = s.Phone,
                YearsOfExperience = s.YearsOfExperience,
                Motivation = s.Motivation,
                CvFilePath = cvPath,
                AppliedAt = now.AddDays(-s.AppliedDaysAgo)
            });
        }

        // Saved jobs
        foreach (var s in seedSaved)
        {
            db.SavedJobs.Add(new SavedJob
            {
                UserId = userByEmail[s.UserEmail.Trim().ToLowerInvariant()].Id,
                JobId = jobByRef[s.JobRef].Id,
                SavedAt = now.AddDays(-s.SavedDaysAgo)
            });
        }

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        logger.LogInformation("Demo data seeded: {Users} users, {Jobs} jobs, {Apps} applications, {Saved} saved jobs.",
            users.Count, jobByRef.Count, seedApps.Count, seedSaved.Count);
    }
}