using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>The single entry point for notifying a user. See docs/notifications.md.</summary>
public interface INotificationHubService
{
    Task<NotificationResult> SendAsync(
        NotificationRequest request,
        CancellationToken cancellationToken = default);

    /// <summary>Sends to many recipients sequentially, to stay under provider rate limits. Run it on a Hangfire worker.</summary>
    Task<IReadOnlyList<NotificationResult>> SendManyAsync(
        IEnumerable<NotificationRequest> requests,
        CancellationToken cancellationToken = default);
}
