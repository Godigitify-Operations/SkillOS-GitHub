using SkillOS.Domain.Enum;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Implementations.Channels;

/// <summary>
/// SMS — registered, but with no operator behind it yet.
///
/// It exists switched off rather than not existing at all, and that is the point of
/// <see cref="IsEnabled"/>. A caller can already write
/// <c>Channels = Email | Sms</c> today: the email goes out, and the SMS comes back as a SKIP with a
/// reason rather than a failure, an exception, or silence. When the operator account exists, this
/// file gains a client and a body, and not one caller changes.
///
/// What it will need, and why none of it is guessed at here:
///
/// - An operator client. GradPilot used Airtel IQ; the choice belongs to whoever holds the account.
/// - <c>ProviderTemplateId</c> on the request, already plumbed through. Indian DLT regulation means
///   the operator will only send pre-registered templates, so the rendered <c>Content</c> is for
///   our logs and the id plus the placeholder values is what actually crosses the wire.
/// - A sender id, also registered with the operator.
/// </summary>
public class SmsChannel : INotificationChannel
{
    public NotificationChannel ChannelType => NotificationChannel.Sms;

    /// <summary>
    /// Hard false, not a config lookup. There is no client to enable, and a setting that promises
    /// one would be a way to turn on a channel that then fails on every send.
    /// </summary>
    public bool IsEnabled => false;

    public bool CanReach(RecipientInfo recipient) => !string.IsNullOrWhiteSpace(recipient.Phone);

    public Task<ChannelDeliveryResult> SendAsync(
        ChannelNotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        // Unreachable while IsEnabled is false — the orchestrator checks first. Returning a skip
        // rather than throwing keeps that true even if someone later flips the flag before writing
        // the client.
        return Task.FromResult(
            ChannelDeliveryResult.Skipped(ChannelType, "No SMS provider is configured."));
    }
}
