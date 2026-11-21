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

        // ExecuteUpdate — one UPDATE statement, no entities loaded and no change tracker involved.
        // A user with a thousand unread notifications would otherwise mean a thousand objects
        // materialized to set two fields on each.
        //
        // The trade is that this bypasses SaveChanges, so the audit columns and domain events that
        // ApplicationDbContext applies do not fire. Acceptable precisely here: "user read their own
        // notifications" is not an auditable business event, and IsRead/ReadAt are the only columns
        // touched. Do NOT copy this pattern to anything a domain event depends on.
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
