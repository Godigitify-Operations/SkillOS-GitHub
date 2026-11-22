using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Onboarding.Commands.SaveLearnerOnboarding;

public class SaveLearnerOnboardingCommand : SaveLearnerOnboardingRequest, IRequest<ErrorOr<LearnerOnboardingResponse>>
{
}
