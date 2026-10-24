using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// Fans one notification out across its channels, in parallel, and collects what each one did.
///
/// Split from <see cref="INotificationHubService"/> so the two stay testable apart: the hub owns
/// policy — resolving the recipient, applying preferences, writing history — and this owns
/// mechanism. Neither knows how any individual channel talks to its provider.
/// </summary>
public interface INotificationChannelOrchestrator
{
    /// <summary>
    /// Returns exactly one result per requested channel, skipped ones included, and never throws
    /// because a channel failed.
    /// </summary>
    Task<IReadOnlyList<ChannelDeliveryResult>> DeliverAsync(
        NotificationRequest request,
        RecipientInfo recipient,
        Guid groupId,
        CancellationToken cancellationToken = default);
}
