using FastEndpoints;

namespace SkillOS.Api.Features.AdminInstitutes;

/// <summary>The super admin's view of partner institutes (<c>University</c> rows) — the Institutes menu.</summary>
public sealed class AdminInstitutesGroup : Group
{
    public AdminInstitutesGroup()
    {
        Configure("api/admin/institutes", ep => ep.Description(x => x.WithTags("Admin Institutes")));
    }
}
