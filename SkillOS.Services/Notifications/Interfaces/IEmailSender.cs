namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// Hands a finished email to a transport.
///
/// The seam between "what to say", which belongs to the template service, and "how it leaves the
/// building", which belongs to a provider SDK. Kept separate from
/// <see cref="INotificationChannel"/> so that swapping the provider is one class implementing this
/// interface, with the channel — preferences, history, error shaping — untouched.
///
/// <c>AcsEmailSender</c> is the implementation: Azure Communication Services.
/// </summary>
public interface IEmailSender
{
    /// <summary>
    /// False when no transport is configured, which is what makes the email channel report itself
    /// disabled rather than failing every send.
    /// </summary>
    bool IsConfigured { get; }

    /// <summary>
    /// Returns the transport's message id where it gives one. Throws on failure — the channel
    /// converts that into a <c>ChannelDeliveryResult</c>, so the exception never escapes a send.
    /// </summary>
    Task<string?> SendAsync(
        string toEmail,
        string? toName,
        string subject,
        string htmlBody,
        string? fromAddressOverride = null,
        CancellationToken cancellationToken = default);
}
