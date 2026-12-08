using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.CheckLearnersByEmail;

public class CheckLearnersByEmailValidator : LocalizedValidatorBase<CheckLearnersByEmailQuery>
{
    public CheckLearnersByEmailValidator()
    {
        RuleFor(x => x.Emails)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .Must(e => e == null || e.Count <= 500)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);

        RuleForEach(x => x.Emails)
            .NotEmpty()
            .WithErrorCode(ErrorCodes.Validation.Required)
            .EmailAddress()
            .WithErrorCode(ErrorCodes.Validation.InvalidEmail);
    }
}
