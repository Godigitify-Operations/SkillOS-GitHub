using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

public interface INotificationTemplateService
{
    /// <summary>Channels the template has no body for are absent from the result (a skip, not an error).</summary>
    Task<IReadOnlyDictionary<NotificationChannel, RenderedTemplate>> RenderForChannelsAsync(
        string templateKey,
        NotificationChannelFlags channels,
        IDictionary<string, object> values,
        CancellationToken cancellationToken = default);

    /// <summary>The operator's approved template id for SMS or WhatsApp; null otherwise.</summary>
    Task<string?> GetProviderTemplateIdAsync(
        string templateKey,
        NotificationChannel channel,
        CancellationToken cancellationToken = default);
}
