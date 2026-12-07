using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.JoinContest;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAuthenticated]
public sealed class JoinContestEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<JoinContestResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public JoinContestEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/join");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Join a live contest";
            s.Description = "Registers the authenticated learner as an active participant in a live contest.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<JoinContestResultDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var inviteKey = Query<string?>("inviteKey", isRequired: false);
        var result = await _mediator.Send(new JoinContestCommand(slug, contestId, inviteKey), ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Joined contest");
    }
}
