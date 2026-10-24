using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// Turns "this template key, these channels, these values" into rendered content per channel.
///
/// This is where one message becomes several. A single <c>NotificationTemplate</c> row holds every
/// channel's wording for one event, and this renders each of them from the same values — so a
/// caller never writes the same sentence twice, and an edit cannot update the email while leaving
/// the SMS stale.
/// </summary>
public interface INotificationTemplateService
{
    /// <summary>
    /// Renders every requested channel the template actually has a body for.
    ///
    /// Channels it says nothing on are ABSENT from the result rather than present with an error.
    /// "This event doesn't go out by SMS" is a decision someone made when they wrote the template,
    /// not a fault, and the orchestrator reads a missing key as a skip rather than a failure.
    /// </summary>
    Task<IReadOnlyDictionary<NotificationChannel, RenderedTemplate>> RenderForChannelsAsync(
        string templateKey,
        NotificationChannelFlags channels,
        IDictionary<string, object> values,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// The operator's approved template id for SMS or WhatsApp, or null for any other channel.
    /// See the note on <see cref="ChannelNotificationRequest.ProviderTemplateId"/> for why those
    /// two need it and the others do not.
    /// </summary>
    Task<string?> GetProviderTemplateIdAsync(
        string templateKey,
        NotificationChannel channel,
        CancellationToken cancellationToken = default);
}
