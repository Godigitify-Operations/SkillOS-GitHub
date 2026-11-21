using FastEndpoints;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Notifications.Commands.MarkAllNotificationsRead;

namespace SkillOS.Api.Features.Notifications.Endpoints;

[SkillOSAuthenticated]
public class MarkAllNotificationsReadEndpoint : EndpointWithoutRequest<
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Patch("/api/notifications/me/read-all");
        Options(x => x.WithTags("Notifications"));
        Summary(s =>
        {
            s.Summary = "Mark every unread notification as read";
            s.Description = "Clears the caller's unread badge in a single statement. Scoped to the "
                          + "caller by UserContext; there is no id to pass.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(new MarkAllNotificationsReadCommand(), ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}
