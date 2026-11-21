using FastEndpoints;

namespace SkillOS.Api.Features.Notifications;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Notifications. Endpoints declare
/// <c>Group&lt;NotificationsGroup&gt;()</c> and a route relative to <c>/api/notifications</c>.
/// </summary>
public sealed class NotificationsGroup : Group
{
    public NotificationsGroup()
    {
        Configure("api/notifications", ep => ep.Description(x => x.WithTags("Notifications")));
    }
}
