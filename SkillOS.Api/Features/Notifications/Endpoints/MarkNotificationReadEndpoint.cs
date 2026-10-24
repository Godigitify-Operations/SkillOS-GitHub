using FastEndpoints;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Notifications.Commands;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;

namespace SkillOS.Api.Features.Notifications.Endpoints;

// Takes an Id from the route, so unlike the list endpoint this one CANNOT rely on the query shape
// for its safety. MarkNotificationReadHandler matches the id against the caller's own UserContext
// in the same predicate it loads by — see the note there.
[SkillOSAuthenticated]
public class MarkNotificationReadEndpoint : Endpoint<
    MarkNotificationReadCommand,
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Patch("/api/notifications/{Id}/read");
        Options(x => x.WithTags("Notifications"));
        Summary(s =>
        {
            s.Summary = "Mark one notification as read";
            s.Description = "Idempotent — marking an already-read notification succeeds. Answers 404 "
                          + "both when the notification does not exist and when it belongs to someone "
                          + "else, deliberately: telling the two apart would confirm which ids are real.";
        });
    }

    public override async Task<Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        MarkNotificationReadCommand req,
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContent(result);
    }
}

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
