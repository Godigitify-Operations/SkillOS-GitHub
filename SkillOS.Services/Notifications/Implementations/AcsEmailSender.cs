using System.Collections.Concurrent;
using Azure;
using Azure.Communication.Email;
using SkillOS.Services.Configuration;
using SkillOS.Services.Notifications.Interfaces;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// Azure Communication Services Email.
///
/// The only class in the notification stack that knows which vendor sends the mail. Everything
/// above it — the channel, the orchestrator, the hub, every caller — talks to
/// <see cref="IEmailSender"/>, so swapping ACS for SES is this one file.
///
/// Settings, all under <c>Email</c>:
///
/// | Key                | Example                                      |
/// |--------------------|----------------------------------------------|
/// | `ConnectionString` | `endpoint=https://….communication.azure.com/;accesskey=…` |
/// | `FromAddress`      | `DoNotReply@techlearns.com`                 |
/// | `FromName`         | `SkillOS` — see below                   |
///
/// <c>FromName</c> is deliberately NOT read here. ACS takes the sender's display name from the
/// sender username configured on the domain in Azure, not from the SDK call, so setting it in this
/// class would be a value with nowhere to go. It stays in configuration because the setting is the
/// obvious place to look for the name, and this note is the answer.
///
/// Put the connection string in <c>secrets.json</c> alongside the database credentials and the JWT
/// key — it carries an access key and must never reach appsettings.json. In Azure, the better
/// long-term answer is managed identity (<c>new EmailClient(endpoint, new DefaultAzureCredential())</c>),
/// which removes the secret entirely; that needs the <c>Azure.Identity</c> package and an identity
/// assigned to the app, so it is a deliberate step rather than something to switch on silently.
///
/// **`FromAddress` must belong to a domain verified in the ACS resource.** ACS rejects anything
/// else outright — it is not a deliverability warning, it is a hard failure, and it is the first
/// thing to check when every send comes back rejected.
/// </summary>
public class AcsEmailSender : IEmailSender
{
    /// <summary>
    /// Azure SDK clients are thread-safe, hold an HTTP pipeline, and are meant to be reused. Scrutor
    /// registers everything here per-scope, so without this cache a new pipeline — and a new
    /// connection pool — would be built for every request that sends a mail.
    ///
    /// Keyed by connection string so a configuration reload produces a new client rather than
    /// quietly keeping the old credentials.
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

    /// <summary>
    /// Needs both a resource to send through and a verified address to send from. Missing either is
    /// the normal state of a fresh checkout, and it has to be a quiet skip — the email channel
    /// reports itself disabled — rather than an exception the first time anything notifies anyone.
    /// </summary>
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
            // Defensive — EmailChannel.IsEnabled already gates this. Explicit, so a future caller
            // reaching the sender directly gets a sentence rather than a NullReferenceException.
            throw new InvalidOperationException(
                "ACS email is not configured. Set Email:ConnectionString and Email:FromAddress.");
        }

        var client = Clients.GetOrAdd(ConnectionString!, static cs => new EmailClient(cs));

        var message = new EmailMessage(
            senderAddress: string.IsNullOrWhiteSpace(fromAddressOverride) ? FromAddress! : fromAddressOverride,
            content: new EmailContent(subject) { Html = htmlBody },
            recipients: new EmailRecipients([new EmailAddress(toEmail, toName)]));

        // WaitUntil.Started, NOT Completed.
        //
        // ACS accepts a message and then delivers it asynchronously; Completed makes the SDK poll
        // its status until delivery finishes, which can take seconds and would hold whatever thread
        // triggered the notification for the whole of it. Since a notification is usually a side
        // effect of something the user is waiting on, that is their latency being spent on our
        // mail server.
        //
        // Started returns as soon as ACS has taken responsibility, and gives back an operation id
        // that is exactly what NotificationLog.ExternalMessageId is for — the handle for asking ACS
        // later what became of this message. GradPilot used Completed and discarded the id, which
        // meant paying for the wait and still having nothing to trace with.
        var operation = await client.SendAsync(WaitUntil.Started, message, cancellationToken);

        _logger.LogDebug(
            "ACS accepted email to {Recipient} with subject {Subject} as operation {OperationId}.",
            toEmail, subject, operation.Id);

        // Accepted, not delivered — which is precisely the distinction NotificationStatus.Sent
        // versus Delivered exists to keep. A bounce arrives later, if at all, and only through an
        // Event Grid subscription on the ACS resource.
        return operation.Id;
    }
}
