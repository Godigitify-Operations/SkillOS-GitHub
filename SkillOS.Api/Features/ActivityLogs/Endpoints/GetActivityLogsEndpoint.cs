using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.ActivityLogs.DTOs;
using SkillOS.Api.Features.ActivityLogs.Queries.GetActivityLogs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.ActivityLogs.Endpoints;

[SkillOSAccess(MenuTypes.ActivityLogs, PermissionType.View)]
public sealed class GetActivityLogsEndpoint : Endpoint<
    GetActivityLogsQuery,
    Results<Ok<ApiResponse<PagedResult<ActivityLogItemDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public GetActivityLogsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("");
        Group<ActivityLogsGroup>();
        Summary(s =>
        {
            s.Summary = "List activity log entries";
            s.Description = "Returns audit entries newest first, paged, with the acting user's name.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<ActivityLogItemDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetActivityLogsQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
