using FastEndpoints;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Notifications.DTOs;
using SkillOS.Api.Features.Notifications.Queries.GetMyNotifications;

namespace SkillOS.Api.Features.Notifications.Endpoints;

// Any signed-in user, reading their own inbox: the query takes no user id.
[SkillOSAuthenticated]
public class GetMyNotificationsEndpoint : Endpoint<
    GetMyNotificationsQuery,
    Results<Ok<ApiResponse<PagedResult<NotificationResponse>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("me");
        Group<NotificationsGroup>();
        Summary(s =>
        {
            s.Summary = "List the signed-in user's notifications";
            s.Description = "Returns the caller's in-app notifications, newest first. Only the InApp "
                          + "channel is returned — email and SMS rows share the same delivery-history "
                          + "table and are not inbox items. Pass UnreadOnly=true for the badge count. "
                          + "SortBy is ignored: an inbox has one meaningful order.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<PagedResult<NotificationResponse>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        GetMyNotificationsQuery req,
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
