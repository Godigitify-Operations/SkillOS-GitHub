using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Notifications.Commands.MarkAllNotificationsRead;

/// <summary>
/// Marks every unread in-app notification of the caller as read — the "clear the badge" action.
/// Takes no id, so there is nothing to check.
/// </summary>
public class MarkAllNotificationsReadCommand : IRequest<ErrorOr<Success>>
{
}
