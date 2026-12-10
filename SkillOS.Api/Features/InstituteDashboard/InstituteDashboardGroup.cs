using FastEndpoints;

namespace SkillOS.Api.Features.InstituteDashboard;

public sealed class InstituteDashboardGroup : Group
{
    public InstituteDashboardGroup()
    {
        Configure("api/institute-admin/dashboard", ep => ep.Description(x => x.WithTags("InstituteDashboard")));
    }
}
