using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.TransferCohortMember;

public class TransferCohortMemberValidator : LocalizedValidatorBase<TransferCohortMemberCommand>
{
    public TransferCohortMemberValidator()
    {
        NotEmpty(x => x.CohortId);
        NotEmpty(x => x.MemberId);
        NotEmpty(x => x.TargetCohortId);
        MaximumLength(x => x.Reason, 500);
    }
}
