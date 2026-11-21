using SkillOS.Domain.Common;
using SkillOS.Api.Features.Notifications.DTOs;

namespace SkillOS.Api.Features.Notifications.Queries.GetMyNotifications;

/// <summary>The caller's inbox, paged. No user id: the caller comes from UserContext.</summary>
public class GetMyNotificationsQuery : SearchQuery<NotificationResponse>
{
    /// <summary>True returns only unread (the badge count); null returns everything.</summary>
    public bool? UnreadOnly { get; set; }
}
