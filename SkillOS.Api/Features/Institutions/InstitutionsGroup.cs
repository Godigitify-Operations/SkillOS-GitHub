using FastEndpoints;

namespace SkillOS.Api.Features.Institutions;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Institutions. Endpoints declare
/// <c>Group&lt;InstitutionsGroup&gt;()</c> and a route relative to <c>/api/institutions</c>.
/// </summary>
public sealed class InstitutionsGroup : Group
{
    public InstitutionsGroup()
    {
        Configure("api/institutions", ep => ep.Description(x => x.WithTags("Institutions")));
    }
}
