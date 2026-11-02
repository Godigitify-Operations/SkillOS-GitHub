using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Learners.DTOs;

namespace SkillOS.Api.Features.Learners.Queries;

public class GetLearnerOnboardingQuery : IRequest<ErrorOr<LearnerOnboardingResponse>>
{
}
