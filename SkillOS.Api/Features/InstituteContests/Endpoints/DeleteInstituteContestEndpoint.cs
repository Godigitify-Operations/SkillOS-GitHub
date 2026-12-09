using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.DeleteInstituteContest;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Delete)]
public sealed class DeleteInstituteContestEndpoint : EndpointWithoutRequest<
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public DeleteInstituteContestEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Delete("{slug}");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Delete an institute contest";
            s.Description = "Soft deletes a contest belonging to the authenticated institute staff member's university.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new DeleteInstituteContestCommand(slug, contestId), ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
