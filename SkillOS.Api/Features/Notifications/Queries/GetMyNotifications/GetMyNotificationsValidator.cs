using SkillOS.Api.Shared.Validation;
using SkillOS.Api.Features.Notifications.DTOs;

namespace SkillOS.Api.Features.Notifications.Queries.GetMyNotifications;

/// <summary>
/// Only the shared paging rules — page &gt; 0, page size ≤ 100, sort direction asc|desc. There is
/// nothing feature-specific to add: the query takes no user id, and <c>UnreadOnly</c> is a bool.
/// </summary>
public class GetMyNotificationsValidator : SearchQueryValidatorBase<GetMyNotificationsQuery, NotificationResponse>
{
}
