using FastEndpoints;

namespace SkillOS.Api.Features.LearnerSubmissions;

public sealed class LearnerSubmissionsGroup : Group
{
    public LearnerSubmissionsGroup()
    {
        Configure("api/learner/submissions", ep => ep.Description(x => x.WithTags("Learner Submissions")));
    }
}
