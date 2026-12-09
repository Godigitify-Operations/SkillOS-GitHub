using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.SubmitContestSolution;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record SubmitContestSolutionRequest(
    string ProblemCode,
    string Language,
    string SourceCode,
    Guid? ContestId = null,
    string? InviteKey = null);

[SkillOSAuthenticated]
public sealed class SubmitContestSolutionEndpoint : Endpoint<
    SubmitContestSolutionRequest,
    Results<Ok<ApiResponse<ContestSubmissionRowDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public SubmitContestSolutionEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/submissions");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Submit a contest solution";
            s.Description = "Saves a participant's source code submission as Pending for manual organizer evaluation via the contest monitor.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ContestSubmissionRowDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        SubmitContestSolutionRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var result = await _mediator.Send(
            new SubmitContestSolutionCommand(slug, req.ProblemCode, req.Language, req.SourceCode, req.ContestId, req.InviteKey),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Submission saved for manual evaluation");
    }
}
