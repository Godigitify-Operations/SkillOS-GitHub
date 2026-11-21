using FastEndpoints;

namespace SkillOS.Api.Features.Onboarding;

public sealed class OnboardingGroup : Group
{
    public OnboardingGroup()
    {
        Configure("api/onboarding", ep => ep.Description(x => x.WithTags("Onboarding")));
    }
}
