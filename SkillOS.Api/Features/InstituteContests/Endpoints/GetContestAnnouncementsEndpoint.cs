using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetContestAnnouncements;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAuthenticated]
public sealed class GetContestAnnouncementsEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<IReadOnlyList<ContestAnnouncementDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetContestAnnouncementsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{slug}/announcements");
        Group<LearnerContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Get contest announcements for participants";
            s.Description = "Returns broadcast announcements for eligible participants in the contest.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<IReadOnlyList<ContestAnnouncementDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var inviteKey = Query<string?>("inviteKey", isRequired: false);
        var result = await _mediator.Send(new GetContestAnnouncementsQuery(slug, contestId, inviteKey), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
