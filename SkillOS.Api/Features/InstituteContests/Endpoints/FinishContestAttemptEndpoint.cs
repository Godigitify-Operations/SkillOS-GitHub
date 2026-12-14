using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.FinishContestAttempt;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record FinishContestAttemptRequest(
    Dictionary<string, string>? Drafts = null,
    Guid? ContestId = null,
    string? InviteKey = null);

[SkillOSAuthenticated]
public sealed class FinishContestAttemptEndpoint(IMediator mediator) : Endpoint<
    FinishContestAttemptRequest,
    Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("{slug}/finish");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Finish a learner's contest attempt";
            s.Description = "Submits any remaining unsent drafts and marks the learner's contest attempt as completed.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        FinishContestAttemptRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var result = await mediator.Send(
            new FinishContestAttemptCommand(slug, req.Drafts, req.ContestId, req.InviteKey),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Contest attempt completed");
    }
}
