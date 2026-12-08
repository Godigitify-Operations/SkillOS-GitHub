using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Commands.TransferCohortMember;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public class TransferCohortMemberEndpoint : Endpoint<
    TransferCohortMemberCommand,
    Results<Ok<ApiResponse<CohortMemberDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public TransferCohortMemberEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{cohortId:guid}/members/{memberId:guid}/transfer");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Transfer a student to another cohort";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CohortMemberDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        TransferCohortMemberCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
