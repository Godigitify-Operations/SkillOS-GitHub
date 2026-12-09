using FluentValidation;

namespace SkillOS.Api.Features.Cohorts.Commands.InviteCohortMentors;

public class InviteCohortMentorsValidator : AbstractValidator<InviteCohortMentorsCommand>
{
    public InviteCohortMentorsValidator()
    {
        RuleFor(x => x.CohortId).NotEmpty();
        RuleFor(x => x.Emails)
            .NotEmpty().WithMessage("At least one mentor email is required.")
            .Must(e => e.Count <= 100).WithMessage("Cannot invite more than 100 mentors at once.");
        RuleForEach(x => x.Emails)
            .NotEmpty()
            .EmailAddress().WithMessage("Invalid mentor email address.");
    }
}
