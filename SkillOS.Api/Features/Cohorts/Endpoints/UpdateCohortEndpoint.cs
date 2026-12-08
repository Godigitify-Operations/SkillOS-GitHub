using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Commands.UpdateCohort;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Edit)]
public class UpdateCohortEndpoint : Endpoint<
    UpdateCohortCommand,
    Results<Ok<ApiResponse<CohortDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateCohortEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("{id:guid}");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Update a cohort";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CohortDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateCohortCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
