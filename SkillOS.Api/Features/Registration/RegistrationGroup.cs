using FastEndpoints;

namespace SkillOS.Api.Features.Registration;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Registration. Endpoints declare
/// <c>Group&lt;RegistrationGroup&gt;()</c> and a route relative to <c>/api/auth</c>.
/// </summary>
public sealed class RegistrationGroup : Group
{
    public RegistrationGroup()
    {
        Configure("api/auth", ep => ep.Description(x => x.WithTags("Registration")));
    }
}
