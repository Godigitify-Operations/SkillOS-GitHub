using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.CreateContestAnnouncement;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record CreateContestAnnouncementRequest(string Message);

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Edit)]
public sealed class CreateContestAnnouncementEndpoint : Endpoint<
    CreateContestAnnouncementRequest,
    Results<Ok<ApiResponse<ContestAnnouncementDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public CreateContestAnnouncementEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/announcements");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Broadcast a contest announcement";
            s.Description = "Saves and broadcasts an announcement message for the specified contest.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ContestAnnouncementDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CreateContestAnnouncementRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new CreateContestAnnouncementCommand(slug, req.Message, contestId), ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Announcement sent");
    }
}
