using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Onboarding.Queries.GetLearnerOnboarding;

public class GetLearnerOnboardingQuery : IRequest<ErrorOr<LearnerOnboardingResponse>>
{
}
