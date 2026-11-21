using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

public interface INotificationChannelOrchestrator
{
    /// <summary>One result per requested channel, skips included. Never throws for a channel failure.</summary>
    Task<IReadOnlyList<ChannelDeliveryResult>> DeliverAsync(
        NotificationRequest request,
        RecipientInfo recipient,
        Guid groupId,
        CancellationToken cancellationToken = default);
}
