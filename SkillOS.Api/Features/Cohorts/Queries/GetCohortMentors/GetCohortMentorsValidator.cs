using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortMentors;

public class GetCohortMentorsValidator : LocalizedValidatorBase<GetCohortMentorsQuery>
{
    public GetCohortMentorsValidator()
    {
        NotEmpty(x => x.CohortId);
    }
}
