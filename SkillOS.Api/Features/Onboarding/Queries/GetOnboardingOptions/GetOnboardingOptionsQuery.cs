using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Onboarding.DTOs;

namespace SkillOS.Api.Features.Onboarding.Queries.GetOnboardingOptions;

public record GetOnboardingOptionsQuery : IRequest<ErrorOr<OnboardingOptionsResponse>>;
