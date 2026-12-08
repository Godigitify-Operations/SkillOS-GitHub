using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Queries.GetCohortLookups;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public class GetCohortLookupsEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<CohortLookupsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCohortLookupsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("lookups");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Get universities, programmes, courses, and instructors for cohort forms";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CohortLookupsDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var result = await _mediator.Send(new GetCohortLookupsQuery(), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
