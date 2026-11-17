using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

public class CreateCourseLabValidator : LocalizedValidatorBase<CreateCourseLabCommand>
{
    public CreateCourseLabValidator()
    {
        NotEmpty(x => x.CourseSlug);
        NotEmpty(x => x.LabCode);
        MaximumLength(x => x.LabCode, 50);
        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);
        RuleFor(x => x.RuntimeLanguage).IsInEnum();
        RuleFor(x => x.TotalPoints).GreaterThan(0).WithMessage("Total points must be greater than zero.");
        RuleFor(x => x.PassPoints).GreaterThanOrEqualTo(0).WithMessage("Pass points must be 0 or greater.");
        RuleFor(x => x.PassPoints).LessThanOrEqualTo(x => x.TotalPoints).When(x => x.TotalPoints > 0).WithMessage("Pass points cannot exceed total points.");
        RuleFor(x => x.AvailableUntil)
            .GreaterThan(x => x.AvailableFrom)
            .When(x => x.AvailableFrom.HasValue && x.AvailableUntil.HasValue)
            .WithMessage("Available until date must be after available from date.");
        RuleFor(x => x.ShortDescription).MaximumLength(500).When(x => !string.IsNullOrEmpty(x.ShortDescription));
    }
}

