using FastEndpoints;

namespace SkillOS.Api.Features.InstituteContests;

public sealed class LearnerContestsGroup : Group
{
    public LearnerContestsGroup()
    {
        Configure("api/contests", ep => ep.Description(x => x.WithTags("Learner Contests")));
    }
}
