using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Commands.RemoveCohortMentor;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Delete)]
public class RemoveCohortMentorEndpoint : Endpoint<
    RemoveCohortMentorCommand,
    Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public RemoveCohortMentorEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("{cohortId:guid}/mentors/{mentorId:guid}");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Remove a mentor or revoke a pending mentor invitation from a cohort";
        });
    }

    public override async Task<Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        RemoveCohortMentorCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
