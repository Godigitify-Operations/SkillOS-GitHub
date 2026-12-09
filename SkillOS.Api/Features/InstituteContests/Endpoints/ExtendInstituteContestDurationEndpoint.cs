using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.ExtendInstituteContestDuration;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record ExtendContestDurationRequest(int ExtraMinutes);

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Edit)]
public sealed class ExtendInstituteContestDurationEndpoint : Endpoint<
    ExtendContestDurationRequest,
    Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public ExtendInstituteContestDurationEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/extend");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Extend contest duration";
            s.Description = "Extends an active or upcoming contest duration by the specified minutes.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<InstituteContestDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        ExtendContestDurationRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new ExtendInstituteContestDurationCommand(slug, req.ExtraMinutes, contestId), ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Contest duration extended");
    }
}
