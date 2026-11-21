using FastEndpoints;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Notifications.Commands.MarkNotificationRead;

namespace SkillOS.Api.Features.Notifications.Endpoints;

// Takes an id: the handler matches it against the caller in the same predicate it loads by.
[SkillOSAuthenticated]
public class MarkNotificationReadEndpoint : Endpoint<
    MarkNotificationReadCommand,
    Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Patch("{id}/read");
        Group<NotificationsGroup>();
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
