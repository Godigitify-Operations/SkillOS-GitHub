using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Domain.Enum;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseAssignment;

public class CreateCourseAssignmentValidator : LocalizedValidatorBase<CreateCourseAssignmentCommand>
{
    public CreateCourseAssignmentValidator()
    {
        NotEmpty(x => x.CourseSlug);
        MaximumLength(x => x.CourseSlug, 200);

        RuleFor(x => x.ModuleId).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);

        NotEmpty(x => x.AssignmentCode);
        MaximumLength(x => x.AssignmentCode, 50);

        NotEmpty(x => x.Title);
        MaximumLength(x => x.Title, 300);

        MaximumLength(x => x.Description, 2000);

        RuleFor(x => x.TotalPoints)
            .GreaterThan(0)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Visibility)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRequest);

        RuleFor(x => x.Description)
            .Must(d => !string.IsNullOrWhiteSpace(System.Text.RegularExpressions.Regex.Replace(d ?? string.Empty, "<[^>]*>", " ")))
            .When(x => x.Visibility == ContentVisibility.VisibleToStudents)
            .WithErrorCode(ErrorCodes.Validation.Required)
            .WithMessage("Instructions are required before publishing an assignment.");

        RuleFor(x => x.DueDate)
            .NotNull()
            .When(x => x.Visibility == ContentVisibility.VisibleToStudents)
            .WithErrorCode(ErrorCodes.Validation.Required)
            .WithMessage("A due date is required before publishing an assignment.");
    }
}
