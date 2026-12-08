using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Queries.GetPublicCohortBySlug;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

public class GetPublicCohortBySlugEndpoint : Endpoint<
    GetPublicCohortBySlugQuery,
    Results<Ok<ApiResponse<CohortDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetPublicCohortBySlugEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("public/{slug}");
        Group<CohortsGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Get public cohort details by slug";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CohortDetailDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetPublicCohortBySlugQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
