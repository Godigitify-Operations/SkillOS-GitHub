using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Learners.DTOs;

namespace SkillOS.Api.Features.Learners.Queries;

public record GetOnboardingOptionsQuery : IRequest<ErrorOr<OnboardingOptionsResponse>>;
