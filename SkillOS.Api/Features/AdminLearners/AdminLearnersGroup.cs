using FastEndpoints;

namespace SkillOS.Api.Features.AdminLearners;

public sealed class AdminLearnersGroup : Group
{
    public AdminLearnersGroup()
    {
        Configure("api/admin/learners", ep => ep.Description(x => x.WithTags("Admin Learners")));
    }
}
