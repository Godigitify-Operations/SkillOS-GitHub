using ErrorOr;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Features.Notifications.Commands.MarkAllNotificationsRead;

public class MarkAllNotificationsReadHandler : IRequestHandler<MarkAllNotificationsReadCommand, ErrorOr<Success>>
{
    private readonly INotificationLogRepository _notifications;
    private readonly UserContext _userContext;

    public MarkAllNotificationsReadHandler(INotificationLogRepository notifications, UserContext userContext)
    {
        _notifications = notifications;
        _userContext = userContext;
    }

    public async Task<ErrorOr<Success>> Handle(
        MarkAllNotificationsReadCommand request,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;

        // ExecuteUpdate: one UPDATE, no entities loaded. It bypasses SaveChanges, so no audit columns or
        // domain events — fine for read flags, don't copy it where a domain event matters.
        await _notifications.Get()
            .Where(n => n.UserId == _userContext.UserId
                && n.Channel == NotificationChannel.InApp
                && !n.IsRead)
            .ExecuteUpdateAsync(
                s => s.SetProperty(n => n.IsRead, true).SetProperty(n => n.ReadAt, now),
                cancellationToken);

        return Result.Success;
    }
}
