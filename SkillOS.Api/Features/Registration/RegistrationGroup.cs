using FastEndpoints;

namespace SkillOS.Api.Features.Registration;

public sealed class RegistrationGroup : Group
{
    public RegistrationGroup()
    {
        Configure("api/auth", ep => ep.Description(x => x.WithTags("Registration")));
    }
}
