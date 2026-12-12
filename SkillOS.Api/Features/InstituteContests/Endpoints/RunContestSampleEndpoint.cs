using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.RunContestSample;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record RunContestSampleRequest(
    string ProblemCode,
    string Language,
    string SourceCode,
    Guid? ContestId = null,
    string? InviteKey = null);

[SkillOSAuthenticated]
public sealed class RunContestSampleEndpoint : Endpoint<
    RunContestSampleRequest,
    Results<Ok<ApiResponse<RunContestSampleResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public RunContestSampleEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/run");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Run contest solution against public sample test cases";
            s.Description = "Executes the learner's code against non-hidden sample test cases via JudgeBox without recording a submission.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<RunContestSampleResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        RunContestSampleRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var result = await _mediator.Send(
            new RunContestSampleCommand(slug, req.ProblemCode, req.Language, req.SourceCode, req.ContestId, req.InviteKey),
            ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Sample test cases evaluated");
    }
}
