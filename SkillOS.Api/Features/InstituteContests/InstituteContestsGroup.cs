using FastEndpoints;

namespace SkillOS.Api.Features.InstituteContests;

public sealed class InstituteContestsGroup : Group
{
    public InstituteContestsGroup()
    {
        Configure("api/institute/contests", ep => ep.Description(x => x.WithTags("Institute Contests")));
    }
}
