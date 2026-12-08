using FluentValidation;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Cohorts.Commands.WithdrawCohortMember;

public class WithdrawCohortMemberValidator : LocalizedValidatorBase<WithdrawCohortMemberCommand>
{
    public WithdrawCohortMemberValidator()
    {
        NotEmpty(x => x.CohortId);
        NotEmpty(x => x.MemberId);
        MaximumLength(x => x.Reason, 500);
    }
}
