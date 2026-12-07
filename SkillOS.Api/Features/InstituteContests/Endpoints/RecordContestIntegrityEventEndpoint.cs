using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.RecordContestIntegrityEvent;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record RecordContestIntegrityEventRequest(
    string Severity,
    string Signal,
    string Detail,
    bool IncrementTabSwitch = true,
    Guid? ContestId = null,
    string? InviteKey = null);

[SkillOSAuthenticated]
public sealed class RecordContestIntegrityEventEndpoint : Endpoint<
    RecordContestIntegrityEventRequest,
    Results<Ok<ApiResponse<ContestIntegrityAlertDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public RecordContestIntegrityEventEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/integrity-events");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Record a contest proctoring integrity event";
            s.Description = "Logs a proctoring integrity alert for an active participant in a live contest.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ContestIntegrityAlertDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        RecordContestIntegrityEventRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var result = await _mediator.Send(
            new RecordContestIntegrityEventCommand(slug, req.Severity, req.Signal, req.Detail, req.IncrementTabSwitch, req.ContestId, req.InviteKey),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Integrity event recorded");
    }
}
