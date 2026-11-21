using ErrorOr;
using MediatR;

namespace SkillOS.Api.Features.Notifications.Commands.MarkNotificationRead;

/// <summary>Takes an id, so the handler checks ownership against UserContext.</summary>
public class MarkNotificationReadCommand : IRequest<ErrorOr<Success>>
{
    public Guid Id { get; set; }
}
