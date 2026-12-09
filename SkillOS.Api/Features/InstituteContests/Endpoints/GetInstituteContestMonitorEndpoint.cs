using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Features.InstituteContests.Queries.GetInstituteContestMonitor;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.View)]
public sealed class GetInstituteContestMonitorEndpoint : EndpointWithoutRequest<
    Results<Ok<ApiResponse<ContestMonitorDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetInstituteContestMonitorEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("{slug}/monitor");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Get live contest monitor data";
            s.Description = "Returns contest details, leaderboard matrix, recent submissions, integrity alerts, and announcements.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ContestMonitorDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new GetInstituteContestMonitorQuery(slug, contestId), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
