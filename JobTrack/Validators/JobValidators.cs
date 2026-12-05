using FluentValidation;
using JobTrack.Data;
using JobTrack.DTO.Jobs;
using JobTrack.Enums;
using JobTrack.Helper;
using Microsoft.EntityFrameworkCore;

namespace JobTrack.Validators;

public abstract class JobRequestValidator<T> : AbstractValidator<T> where T : AddJobRequest
{
    private static readonly string[] Currencies = { "USD", "GEL", "EUR" };

    protected JobRequestValidator(DataContext db)
    {
        RuleLevelCascadeMode = CascadeMode.Stop;

        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Title is required.")
            .Length(5, 100).WithMessage("Title must be between 5 and 100 characters.");

        RuleFor(x => x.Description)
            .NotEmpty().WithMessage("Description is required.")
            .MinimumLength(50).WithMessage("Description must be at least 50 characters long.");

        RuleFor(x => x.SalaryMin)
            .GreaterThanOrEqualTo(0).WithMessage("Minimum salary cannot be negative.")
            .When(x => x.SalaryMin.HasValue);

        RuleFor(x => x.SalaryMax)
            .GreaterThanOrEqualTo(0).WithMessage("Maximum salary cannot be negative.")
            .When(x => x.SalaryMax.HasValue);

        RuleFor(x => x.SalaryMax)
            .GreaterThanOrEqualTo(x => x.SalaryMin!.Value).WithMessage("Maximum salary must not be less than minimum salary.")
            .When(x => x.SalaryMin.HasValue && x.SalaryMax.HasValue);

        RuleFor(x => x.Currency)
            .Must(c => !string.IsNullOrWhiteSpace(c) && Currencies.Contains(c.Trim().ToUpperInvariant()))
            .WithMessage("Currency must be USD, GEL or EUR.");

        RuleFor(x => x.JobType).IsInEnum().WithMessage("Job type is invalid.");
        RuleFor(x => x.WorkMode).IsInEnum().WithMessage("Work mode is invalid.");
        RuleFor(x => x.ExperienceLevel).IsInEnum().WithMessage("Experience level is invalid.");

        RuleFor(x => x.MinYears)
            .GreaterThanOrEqualTo(0).WithMessage("Minimum years cannot be negative.")
            .When(x => x.MinYears.HasValue);

        RuleFor(x => x.MaxYears)
            .GreaterThanOrEqualTo(x => x.MinYears!.Value).WithMessage("Maximum years must not be less than minimum years.")
            .When(x => x.MinYears.HasValue && x.MaxYears.HasValue);

        RuleFor(x => x.City)
            .NotEmpty().WithMessage("City is required.")
            .MaximumLength(100).WithMessage("City must be at most 100 characters.");

        RuleFor(x => x.Country)
            .NotEmpty().WithMessage("Country is required.")
            .MaximumLength(100).WithMessage("Country must be at most 100 characters.");

        RuleFor(x => x.ExpiresAt)
      .Must(d => d > DateOnly.FromDateTime(DateTime.UtcNow))
      .WithMessage("Expiration date must be in the future.");

        RuleFor(x => x.CompanyName)
            .NotEmpty().WithMessage("Company name is required.")
            .MaximumLength(100).WithMessage("Company name must be at most 100 characters.");

        RuleFor(x => x.Category).IsInEnum().WithMessage("Category is invalid.");

        RuleFor(x => x.Status)
            .Must(s => s == JobStatus.Draft || s == JobStatus.Active)
            .WithMessage("Status must be Draft or Active. Use the close endpoint to close a job.");
    }
}

public class AddJobRequestValidator : JobRequestValidator<AddJobRequest>
{
    public AddJobRequestValidator(DataContext db) : base(db) { }
}

public class EditJobRequestValidator : JobRequestValidator<EditJobRequest>
{
    public EditJobRequestValidator(DataContext db) : base(db) { }
}

public class JobFilterRequestValidator : AbstractValidator<JobFilterRequest>
{
    private static readonly string[] SortOptions = { "newest", "salary", "applicants" };

    public JobFilterRequestValidator()
    {
        RuleLevelCascadeMode = CascadeMode.Stop;

        RuleFor(x => x.Page).GreaterThanOrEqualTo(1).WithMessage("Page must be at least 1.");
        RuleFor(x => x.PageSize).InclusiveBetween(1, 50).WithMessage("Page size must be between 1 and 50.");

        RuleFor(x => x.SalaryMax)
            .GreaterThanOrEqualTo(x => x.SalaryMin!.Value).WithMessage("SalaryMin must not be greater than SalaryMax.")
            .When(x => x.SalaryMin.HasValue && x.SalaryMax.HasValue);

        RuleFor(x => x.SortBy)
            .Must(s => SortOptions.Contains((s ?? "").ToLowerInvariant()))
            .WithMessage("SortBy must be one of: newest, salary, applicants.");
    }
}