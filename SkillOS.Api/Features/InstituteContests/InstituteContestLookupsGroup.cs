using FastEndpoints;

namespace SkillOS.Api.Features.InstituteContests;

public sealed class InstituteContestLookupsGroup : Group
{
    public InstituteContestLookupsGroup()
    {
        Configure("api/institute/contest-lookups", ep => ep.Description(x => x.WithTags("Institute Contests")));
    }
}
