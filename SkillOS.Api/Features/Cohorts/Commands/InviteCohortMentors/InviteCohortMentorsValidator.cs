using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.InviteCohortMentors;

public class InviteCohortMentorsValidator : LocalizedValidatorBase<InviteCohortMentorsCommand>
{
    public InviteCohortMentorsValidator()
    {
        NotEmpty(x => x.CohortId);
        RuleFor(x => x.Semester)
            .InclusiveBetween(1, 12)
            .When(x => x.Semester.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
        NotEmpty(x => x.Emails);
        RuleFor(x => x.Emails)
            .Must(e => e == null || e.Count <= 100)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
        RuleForEach(x => x.Emails)
            .NotEmpty().WithErrorCode(ErrorCodes.Validation.Required)
            .MaximumLength(255).WithErrorCode(ErrorCodes.Validation.MaxLength)
            .EmailAddress().WithErrorCode(ErrorCodes.Validation.InvalidEmail);
    }
}
