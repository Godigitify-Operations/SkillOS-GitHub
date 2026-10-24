using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Notifications.Commands;

/// <summary>
/// Marks one of the caller's notifications read.
///
/// This one DOES take an id, unlike the query beside it — you have to say which. The ownership
/// check therefore moves into the handler, which matches the id against the caller's own
/// <c>UserContext.UserId</c> before touching anything. Without that, <c>[SkillOSAuthenticated]</c>
/// would let any signed-in user mark any other user's notification read.
/// </summary>
public class MarkNotificationReadCommand : IRequest<ErrorOr<Success>>
{
    public Guid Id { get; set; }
}

/// <summary>
/// Marks every unread in-app notification of the caller as read — the "clear the badge" action.
/// Takes no id, so there is nothing to check.
/// </summary>
public class MarkAllNotificationsReadCommand : IRequest<ErrorOr<Success>>
{
}
