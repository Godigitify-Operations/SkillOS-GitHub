using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Notifications.Commands.MarkAllNotificationsRead;

public class MarkAllNotificationsReadCommand : IRequest<ErrorOr<Success>>
{
}
