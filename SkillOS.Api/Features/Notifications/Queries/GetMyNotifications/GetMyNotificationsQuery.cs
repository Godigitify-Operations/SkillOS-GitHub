using SkillOS.Domain.Common;
using SkillOS.Api.Features.Notifications.DTOs;

namespace SkillOS.Api.Features.Notifications.Queries.GetMyNotifications;

/// <summary>
/// The caller's own in-app inbox, paged.
///
/// Takes no user id, exactly like <c>GetMyPermissionsQuery</c>: the user comes from
/// <see cref="UserContext"/>, so there is no parameter a caller could change to read somebody
/// else's notifications. That is what makes <c>[SkillOSAuthenticated]</c> safe on the endpoint —
/// see the note on the attribute.
/// </summary>
public class GetMyNotificationsQuery : SearchQuery<NotificationResponse>
{
    /// <summary>
    /// True returns only unread. Null (the default) returns everything, so the same endpoint serves
    /// both the badge count and the full list.
    /// </summary>
    public bool? UnreadOnly { get; set; }
}
