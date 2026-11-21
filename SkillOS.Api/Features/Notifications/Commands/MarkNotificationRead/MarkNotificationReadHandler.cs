using ErrorOr;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Features.Notifications.Commands.MarkNotificationRead;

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
