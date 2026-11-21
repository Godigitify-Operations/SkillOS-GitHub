using System.Collections.Concurrent;
using Azure;
using Azure.Communication.Email;
using SkillOS.Services.Configuration;
using SkillOS.Services.Notifications.Interfaces;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// Azure Communication Services email — the only vendor-specific class in the notification stack.
/// FromAddress must be on a domain verified in the ACS resource. FromName is not read: ACS uses the
/// verified sender's display name.
/// </summary>
public class AcsEmailSender : IEmailSender
{
    /// <summary>
    /// EmailClient is thread-safe and owns an HTTP pipeline; this class is scoped, so clients are cached,
    /// keyed by connection string so a config reload gets a new one.
    /// </summary>
    private static readonly ConcurrentDictionary<string, EmailClient> Clients = new();

    private readonly EmailOptions _options;
    private readonly ILogger<AcsEmailSender> _logger;

    public AcsEmailSender(AppConfiguration configuration, ILogger<AcsEmailSender> logger)
    {
        _options = configuration.Email;
        _logger = logger;
    }

    private string? ConnectionString => _options.ConnectionString;
    private string? FromAddress => _options.FromAddress;

    /// <summary>Needs both settings. Missing either makes the email channel a quiet skip.</summary>
    public bool IsConfigured => _options.IsConfigured;

    public async Task<string?> SendAsync(
        string toEmail,
        string? toName,
        string subject,
        string htmlBody,
        string? fromAddressOverride = null,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            throw new InvalidOperationException(
                "ACS email is not configured. Set Email:ConnectionString and Email:FromAddress.");
        }

        var client = Clients.GetOrAdd(ConnectionString!, static cs => new EmailClient(cs));

        var message = new EmailMessage(
            senderAddress: string.IsNullOrWhiteSpace(fromAddressOverride) ? FromAddress! : fromAddressOverride,
            content: new EmailContent(subject) { Html = htmlBody },
            recipients: new EmailRecipients([new EmailAddress(toEmail, toName)]));

        // WaitUntil.Started: return once ACS accepts the message instead of polling until delivery, and
        // keep the operation id as NotificationLog.ExternalMessageId.
        var operation = await client.SendAsync(WaitUntil.Started, message, cancellationToken);

        _logger.LogDebug(
            "ACS accepted email to {Recipient} with subject {Subject} as operation {OperationId}.",
            toEmail, subject, operation.Id);

        // Accepted, not delivered. Bounces only arrive via Event Grid.
        return operation.Id;
    }
}
