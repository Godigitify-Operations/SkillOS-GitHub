using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Api.Features.Onboarding.DTOs;
using SkillOS.Api.Features.Onboarding.Queries.GetOnboardingOptions;

namespace SkillOS.Api.Features.Onboarding.Endpoints;

public class GetOnboardingOptionsEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<OnboardingOptionsResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetOnboardingOptionsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("/api/learners/onboarding/options", "/api/catalog/options");
        AllowAnonymous();
        Options(x => x.WithTags("Learners", "Onboarding", "Catalog"));
        Summary(s =>
        {
            s.Summary = "Get onboarding options and catalog metadata";
            s.Description = "Returns master education stages, courses by stage, tech roles, learning languages, and top institutions from the backend database.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<OnboardingOptionsResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetOnboardingOptionsQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
