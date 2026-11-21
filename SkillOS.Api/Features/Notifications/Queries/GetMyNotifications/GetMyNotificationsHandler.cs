using ErrorOr;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Notifications.DTOs;

namespace SkillOS.Api.Features.Notifications.Queries.GetMyNotifications;

/// <summary>
/// Reads the caller's in-app inbox.
/// </summary>
public class GetMyNotificationsHandler
    : IRequestHandler<GetMyNotificationsQuery, ErrorOr<PagedResult<NotificationResponse>>>
{
    private readonly INotificationLogRepository _notifications;
    private readonly UserContext _userContext;

    public GetMyNotificationsHandler(INotificationLogRepository notifications, UserContext userContext)
    {
        _notifications = notifications;
        _userContext = userContext;
    }

    public async Task<ErrorOr<PagedResult<NotificationResponse>>> Handle(
        GetMyNotificationsQuery request,
        CancellationToken cancellationToken)
    {
        var query = _notifications.Get()
            .AsNoTracking()
            // The caller, from the token — never from the request. This single line is what the
            // endpoint's [SkillOSAuthenticated] rests on.
            .Where(n => n.UserId == _userContext.UserId)
            // InApp only. Email and SMS rows live in the same table as delivery history, and
            // showing them here would put a copy of every email in the notification bell.
            .Where(n => n.Channel == NotificationChannel.InApp);

        if (request.UnreadOnly == true)
        {
            query = query.Where(n => !n.IsRead);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.ToLower();
            query = query.Where(n =>
                (n.Title != null && n.Title.ToLower().Contains(search)) ||
                (n.Message != null && n.Message.ToLower().Contains(search)));
        }

        // Newest first, always. An inbox has one meaningful order, and SortBy is deliberately not
        // honoured here — a silently-ignored sort parameter is worse than one that was never
        // offered. The composite index (user_id, channel, created_at DESC) serves this directly.
        query = query.OrderByDescending(n => n.CreatedAt);

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(n => new NotificationResponse
            {
                Id = n.Id,
                GroupId = n.GroupId,
                Channel = n.Channel,
                Priority = n.Priority,
                TemplateKey = n.TemplateKey,
                Title = n.Title,
                Message = n.Message,
                IsRead = n.IsRead,
                ReadAt = n.ReadAt,
                Data = n.Data,
                CreatedAt = n.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<NotificationResponse>
        {
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize,
            Items = items,
        };
    }
}
