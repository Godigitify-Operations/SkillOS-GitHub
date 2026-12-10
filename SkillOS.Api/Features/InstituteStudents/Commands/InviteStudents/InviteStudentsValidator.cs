using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteStudents.Commands.InviteStudents;

public class InviteStudentsValidator : LocalizedValidatorBase<InviteStudentsCommand>
{
    public InviteStudentsValidator()
    {
        RuleFor(x => x.Semester)
            .InclusiveBetween(1, 12)
            .When(x => x.Semester.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleFor(x => x.Students)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .Must(s => s != null && s.Count <= 500)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.Students).ChildRules(student =>
        {
            student.RuleFor(s => s.Email)
                .NotEmpty()
                .WithErrorCode(ErrorCodes.Validation.Required)
                .EmailAddress()
                .WithErrorCode(ErrorCodes.Validation.InvalidEmail)
                .MaximumLength(255)
                .WithErrorCode(ErrorCodes.Validation.MaxLength);

            student.RuleFor(s => s.FullName)
                .MaximumLength(250)
                .WithErrorCode(ErrorCodes.Validation.MaxLength);

            student.RuleFor(s => s.RollNumber)
                .MaximumLength(100)
                .WithErrorCode(ErrorCodes.Validation.MaxLength);
        });
    }
}
