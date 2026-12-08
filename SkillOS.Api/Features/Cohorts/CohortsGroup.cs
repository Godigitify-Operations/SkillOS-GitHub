using FastEndpoints;

namespace SkillOS.Api.Features.Cohorts;

public sealed class CohortsGroup : Group
{
    public CohortsGroup()
    {
        Configure("api/cohorts", ep => ep.Description(x => x.WithTags("Cohorts")));
    }
}
