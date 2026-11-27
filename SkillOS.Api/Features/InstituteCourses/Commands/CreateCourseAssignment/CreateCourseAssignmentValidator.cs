using FluentValidation;
using SkillOS.Api.Shared.Validation;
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
    }
}
