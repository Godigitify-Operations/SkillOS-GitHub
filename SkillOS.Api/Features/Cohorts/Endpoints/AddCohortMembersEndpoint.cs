using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Commands.AddCohortMembers;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Add)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Add)]
public class AddCohortMembersEndpoint : Endpoint<
    AddCohortMembersCommand,
    Results<Ok<ApiResponse<List<CohortMemberDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public AddCohortMembersEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{cohortId:guid}/members");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Add existing learners to a cohort";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<CohortMemberDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        AddCohortMembersCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
