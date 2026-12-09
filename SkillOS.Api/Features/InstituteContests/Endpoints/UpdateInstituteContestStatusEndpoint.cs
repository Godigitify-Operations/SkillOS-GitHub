using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.UpdateInstituteContestStatus;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record UpdateContestStatusRequest(string Status);

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Edit)]
public sealed class UpdateInstituteContestStatusEndpoint : Endpoint<
    UpdateContestStatusRequest,
    Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public UpdateInstituteContestStatusEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Put("{slug}/status");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Update contest status";
            s.Description = "Transitions a contest status following allowed lifecycle rules (draft, upcoming, live, ended).";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateContestStatusRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new UpdateInstituteContestStatusCommand(slug, req.Status, contestId), ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Contest status updated");
    }
}
