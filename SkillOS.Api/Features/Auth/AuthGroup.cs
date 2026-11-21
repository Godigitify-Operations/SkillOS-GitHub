using FastEndpoints;

namespace SkillOS.Api.Features.Auth;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Auth. Endpoints declare
/// <c>Group&lt;AuthGroup&gt;()</c> and a route relative to <c>/api/auth</c>.
/// </summary>
public sealed class AuthGroup : Group
{
    public AuthGroup()
    {
        Configure("api/auth", ep => ep.Description(x => x.WithTags("Auth")));
    }
}
