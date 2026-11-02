using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Learners.DTOs;

namespace SkillOS.Api.Features.Learners.Commands;

public class SaveLearnerOnboardingCommand : SaveLearnerOnboardingRequest, IRequest<ErrorOr<LearnerOnboardingResponse>>
{
}
