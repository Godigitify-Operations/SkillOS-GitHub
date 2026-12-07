using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.EvaluateContestSubmission;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record EvaluateContestSubmissionRequest(
    string Verdict,
    int Score,
    int RuntimeMs);

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Edit)]
public sealed class EvaluateContestSubmissionEndpoint : Endpoint<
    EvaluateContestSubmissionRequest,
    Results<Ok<ApiResponse<ContestSubmissionRowDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public EvaluateContestSubmissionEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/submissions/{submissionId:guid}/evaluate");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Evaluate a contest submission";
            s.Description = "Manually applies an authoritative verdict, score, and runtime to a Pending contest submission and updates leaderboard standings.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ContestSubmissionRowDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        EvaluateContestSubmissionRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var submissionId = Route<Guid>("submissionId");
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(
            new EvaluateContestSubmissionCommand(slug, submissionId, req.Verdict, req.Score, req.RuntimeMs, contestId),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Submission evaluated");
    }
}
