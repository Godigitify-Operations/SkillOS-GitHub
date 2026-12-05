using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.CreateInstituteContest;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Add)]
public sealed class CreateInstituteContestEndpoint : Endpoint<
    CreateInstituteContestCommand,
    Results<Created<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateInstituteContestEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Create an institute contest";
            s.Description = "Atomically creates a contest, its problem set, and cohort links scoped to the caller's university.";
        });
    }

    public override async Task<Results<Created<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateInstituteContestCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrCreated(
            result,
            result.IsError ? string.Empty : $"/api/institute/contests/{result.Value.Slug}",
            "Contest created successfully");
    }
}
