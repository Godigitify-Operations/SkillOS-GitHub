using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.UpdateInstituteContest;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Edit)]
public sealed class UpdateInstituteContestEndpoint : Endpoint<
    UpdateInstituteContestCommand,
    Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateInstituteContestEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("{slug}");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Update an institute or global contest";
            s.Description = "Updates contest metadata, schedule, proctoring, scoring, cohorts, and problems.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateInstituteContestCommand req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(req with { Slug = slug, ContestId = contestId }, ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Contest updated successfully");
    }
}
