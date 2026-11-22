namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>Email transport, so swapping the provider touches one class. Implemented by AcsEmailSender.</summary>
public interface IEmailSender
{
    bool IsConfigured { get; }

    /// <summary>Returns the provider's message id. Throws on failure; the channel converts it to a result.</summary>
    Task<string?> SendAsync(
        string toEmail,
        string? toName,
        string subject,
        string htmlBody,
        string? fromAddressOverride = null,
        CancellationToken cancellationToken = default);
}
