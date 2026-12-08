using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.AddCohortMembers;

public class AddCohortMembersValidator : LocalizedValidatorBase<AddCohortMembersCommand>
{
    public AddCohortMembersValidator()
    {
        NotEmpty(x => x.CohortId);

        RuleFor(x => x.Emails)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Cohort.EmailsRequired)
            .Must(e => e == null || e.Count <= 500)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.Emails)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .EmailAddress()
            .WithErrorCode(ErrorCodes.Validation.InvalidEmail);

        RuleFor(x => x.EnrollmentSource)
            .IsInEnum()
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
