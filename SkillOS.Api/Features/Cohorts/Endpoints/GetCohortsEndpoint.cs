using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Queries.GetCohorts;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public class GetCohortsEndpoint : Endpoint<
    GetCohortsQuery,
    Results<Ok<ApiResponse<CohortListResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCohortsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "List cohorts / batches with summary KPIs";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CohortListResponseDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCohortsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
