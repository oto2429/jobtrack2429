using FluentValidation;
using JobTrack.DTO.Applications;

namespace JobTrack.Validators;

public class ApplyRequestValidator : AbstractValidator<ApplyRequest>
{
    private static readonly string[] Extensions = { ".pdf", ".doc", ".docx" };
    private const long MaxBytes = 5 * 1024 * 1024;

    public ApplyRequestValidator()
    {
        RuleLevelCascadeMode = CascadeMode.Stop;

        RuleFor(x => x.FirstName)
            .NotEmpty().WithMessage("First name is required.")
            .MaximumLength(50).WithMessage("First name must be at most 50 characters.");

        RuleFor(x => x.LastName)
            .NotEmpty().WithMessage("Last name is required.")
            .MaximumLength(50).WithMessage("Last name must be at most 50 characters.");

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email is required.")
            .MaximumLength(256).WithMessage("Email must be at most 256 characters.")
            .EmailAddress().WithMessage("Email format is invalid.");

        RuleFor(x => x.Phone)
            .NotEmpty().WithMessage("Phone number is required.")
            .Matches(@"^\+?[0-9\s\-()]{7,20}$").WithMessage("Phone number format is invalid.");

        RuleFor(x => x.YearsOfExperience)
            .InclusiveBetween(0, 60).WithMessage("Years of experience must be between 0 and 60.")
            .When(x => x.YearsOfExperience.HasValue);

        RuleFor(x => x.Motivation)
            .NotEmpty().WithMessage("Motivation is required.")
            .MaximumLength(2000).WithMessage("Motivation must be at most 2000 characters.");

        // the CV file is optional, but if it is sent it must be valid
        When(x => x.Cv is not null, () =>
        {
            RuleFor(x => x.Cv!)
                .Must(f => f.Length > 0).WithMessage("CV file is empty.")
                .Must(f => f.Length <= MaxBytes).WithMessage("CV must be at most 5 MB.")
                .Must(f => Extensions.Contains(Path.GetExtension(f.FileName).ToLowerInvariant()))
                .WithMessage("CV must be a .pdf, .doc or .docx file.");
        });
    }
}