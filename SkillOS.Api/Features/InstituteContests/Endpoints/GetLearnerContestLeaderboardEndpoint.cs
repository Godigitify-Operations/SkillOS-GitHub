using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetLearnerContestLeaderboard;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.StudentLeaderboard, PermissionType.View)]
public sealed class GetLearnerContestLeaderboardEndpoint : Endpoint<
    GetLearnerContestLeaderboardQuery,
    Results<Ok<ApiResponse<LearnerLeaderboardPageDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetLearnerContestLeaderboardEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("leaderboard");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Get contest leaderboard visible to the authenticated learner";
            s.Description = "Returns ranked contest participants for contests visible to the authenticated learner.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<LearnerLeaderboardPageDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetLearnerContestLeaderboardQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
