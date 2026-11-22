using FastEndpoints;

namespace SkillOS.Api.Features.Notifications;

public sealed class NotificationsGroup : Group
{
    public NotificationsGroup()
    {
        Configure("api/notifications", ep => ep.Description(x => x.WithTags("Notifications")));
    }
}
