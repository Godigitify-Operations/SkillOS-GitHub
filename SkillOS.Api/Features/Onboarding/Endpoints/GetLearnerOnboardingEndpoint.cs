using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Onboarding.DTOs;
using SkillOS.Api.Features.Onboarding.Queries.GetLearnerOnboarding;

namespace SkillOS.Api.Features.Onboarding.Endpoints;

[SkillOSAuthenticated]
public class GetLearnerOnboardingEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<LearnerOnboardingResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetLearnerOnboardingEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/learners/onboarding", "/api/learners/profile/onboarding");
        Options(x => x.WithTags("Learners", "Onboarding"));
        Summary(s =>
        {
            s.Summary = "Get learner onboarding profile";
            s.Description = "Returns the saved onboarding profile and completion status for the authenticated learner from the database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LearnerOnboardingResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetLearnerOnboardingQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
