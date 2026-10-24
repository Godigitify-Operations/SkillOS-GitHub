using ErrorOr;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Features.Notifications.Commands;

public class MarkNotificationReadHandler : IRequestHandler<MarkNotificationReadCommand, ErrorOr<Success>>
{
    private readonly INotificationLogRepository _notifications;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public MarkNotificationReadHandler(
        INotificationLogRepository notifications,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _notifications = notifications;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        MarkNotificationReadCommand request,
        CancellationToken cancellationToken)
    {
        // Id AND owner in the same predicate, not a lookup followed by a check. Fetching by id
        // first and comparing afterwards is the version people write, and it is one early return
        // away from being an authorization hole.
        var notification = await _notifications.Get()
            .FirstOrDefaultAsync(
                n => n.Id == request.Id && n.UserId == _userContext.UserId,
                cancellationToken);

        if (notification is null)
        {
            // Deliberately NotFound rather than Forbidden, and NOTIF_002 shares NOTIF_001's message
            // for the same reason: distinguishing "does not exist" from "is not yours" tells an
            // attacker which ids are real. There is nothing a caller can legitimately do with that.
            return Error.NotFound(
                ErrorCodes.Notification.NotFound,
                _localizer[ErrorCodes.Notification.NotFound]);
        }

        // Idempotent. Marking a read notification read again is a duplicate click, not an error,
        // and returning success keeps clients from having to special-case it.
        if (notification.IsRead)
        {
            return Result.Success;
        }

        notification.IsRead = true;
        notification.ReadAt = DateTime.UtcNow;

        await _notifications.UpdateAsync(notification, cancellationToken);
        await _notifications.SaveChangesAsync(cancellationToken);

        return Result.Success;
    }
}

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
