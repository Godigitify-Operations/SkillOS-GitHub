using FastEndpoints;

namespace SkillOS.Api.Features.Onboarding;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Onboarding. Endpoints declare
/// <c>Group&lt;OnboardingGroup&gt;()</c> and a route relative to <c>/api/onboarding</c>.
/// </summary>
public sealed class OnboardingGroup : Group
{
    public OnboardingGroup()
    {
        Configure("api/onboarding", ep => ep.Description(x => x.WithTags("Onboarding")));
    }
}
