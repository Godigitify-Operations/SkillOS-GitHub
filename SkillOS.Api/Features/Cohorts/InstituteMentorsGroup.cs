using FastEndpoints;

namespace SkillOS.Api.Features.Cohorts;

public sealed class InstituteMentorsGroup : Group
{
    public InstituteMentorsGroup()
    {
        Configure("api/institute/mentors", ep => ep.Description(x => x.WithTags("Institute Mentors")));
    }
}
