using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Commands.WithdrawCohortMember;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public class WithdrawCohortMemberEndpoint : Endpoint<
    WithdrawCohortMemberCommand,
    Results<Ok<ApiResponse<CohortMemberDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public WithdrawCohortMemberEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{cohortId:guid}/members/{memberId:guid}/withdraw");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Withdraw a student from a cohort";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CohortMemberDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        WithdrawCohortMemberCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
