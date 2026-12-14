using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.SaveContestDrafts;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record SaveContestDraftsRequest(
    Dictionary<string, string> Drafts,
    Guid? ContestId = null,
    string? InviteKey = null);

[SkillOSAuthenticated]
public sealed class SaveContestDraftsEndpoint(IMediator mediator) : Endpoint<
    SaveContestDraftsRequest,
    Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Put("{slug}/drafts");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Save learner contest code drafts to the cloud";
            s.Description = "Persists the learner's in-progress code drafts for autosave and server-owned auto-submission.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<bool>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        SaveContestDraftsRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var result = await mediator.Send(
            new SaveContestDraftsCommand(slug, req.Drafts ?? new Dictionary<string, string>(), req.ContestId, req.InviteKey),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Drafts saved");
    }
}
