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
        // Id and owner in one predicate — never load by id and check afterwards.
        var notification = await _notifications.Get()
            .FirstOrDefaultAsync(
                n => n.Id == request.Id && n.UserId == _userContext.UserId,
                cancellationToken);

        if (notification is null)
        {
            // NotFound, not Forbidden: "not yours" must look the same as "doesn't exist".
            return Error.NotFound(
                ErrorCodes.Notification.NotFound,
                _localizer[ErrorCodes.Notification.NotFound]);
        }

        // Idempotent.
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
