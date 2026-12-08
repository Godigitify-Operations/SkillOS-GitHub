using FluentValidation;
using SkillOS.Api.Shared.Validation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortMembers;

public class GetCohortMembersValidator : LocalizedValidatorBase<GetCohortMembersQuery>
{
    public GetCohortMembersValidator()
    {
        NotEmpty(x => x.CohortId);
        MaximumLength(x => x.Search, 200);

        RuleFor(x => x.Status)
            .IsInEnum()
            .When(x => x.Status.HasValue)
            .WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }
}
