using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.InstituteContests.Commands.ResolveContestIntegrityAlert;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record ResolveContestIntegrityAlertRequest(bool? Resolved = null, bool? Approved = null);

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.Edit)]
public sealed class ResolveContestIntegrityAlertEndpoint : Endpoint<
    ResolveContestIntegrityAlertRequest,
    Results<Ok<ApiResponse<ContestIntegrityAlertDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public ResolveContestIntegrityAlertEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{slug}/integrity-alerts/{alertId:guid}/resolve");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Resolve or reopen a contest integrity alert";
            s.Description = "Marks an integrity alert as resolved or reopens it for the specified contest.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ContestIntegrityAlertDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        ResolveContestIntegrityAlertRequest req,
        CancellationToken ct)
    {
        var slug = Route<string>("slug") ?? string.Empty;
        var alertId = Route<Guid>("alertId");
        var contestId = Query<Guid?>("contestId", isRequired: false);
        var result = await _mediator.Send(new ResolveContestIntegrityAlertCommand(slug, alertId, req.Resolved, contestId, req.Approved), ct);
        return ResponseHandler.ProcessErrorOrOk(result, "Integrity alert updated");
    }
}
