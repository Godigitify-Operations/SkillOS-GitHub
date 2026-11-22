using FastEndpoints;

namespace SkillOS.Api.Features.TechRoles;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/TechRoles. Endpoints declare
/// <c>Group&lt;TechRolesGroup&gt;()</c> and a route relative to <c>/api/tech-roles</c>.
/// </summary>
public sealed class TechRolesGroup : Group
{
    public TechRolesGroup()
    {
        Configure("api/tech-roles", ep => ep.Description(x => x.WithTags("Tech Roles")));
    }
}
