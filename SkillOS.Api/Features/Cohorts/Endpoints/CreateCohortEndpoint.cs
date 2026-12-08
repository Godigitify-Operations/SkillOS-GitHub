using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Commands.CreateCohort;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Add)]
[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.Add)]
public class CreateCohortEndpoint : Endpoint<
    CreateCohortCommand,
    Results<Created<ApiResponse<CohortDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateCohortEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Create a University or Public cohort";
        });
    }

    public override async Task<Results<Created<ApiResponse<CohortDetailDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateCohortCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrCreated(
            result,
            result.IsError ? string.Empty : $"/api/cohorts/{result.Value.Id}");
    }
}
