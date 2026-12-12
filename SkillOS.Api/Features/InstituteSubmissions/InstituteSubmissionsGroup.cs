using FastEndpoints;

namespace SkillOS.Api.Features.InstituteSubmissions;

public sealed class InstituteSubmissionsGroup : Group
{
    public InstituteSubmissionsGroup()
    {
        Configure("api/institute/submissions", ep => ep.Description(x => x.WithTags("Institute Submissions")));
    }
}
