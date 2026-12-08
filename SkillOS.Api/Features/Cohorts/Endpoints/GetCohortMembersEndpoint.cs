using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Queries.GetCohortMembers;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public class GetCohortMembersEndpoint : Endpoint<
    GetCohortMembersQuery,
    Results<Ok<ApiResponse<List<CohortMemberDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetCohortMembersEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{cohortId:guid}/members");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "List members of a cohort";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<CohortMemberDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetCohortMembersQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
