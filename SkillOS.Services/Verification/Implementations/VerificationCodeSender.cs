using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Services.Configuration;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Verification.Interfaces;
using SkillOS.Services.Verification.Models;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Verification.Implementations;

/// <summary>
/// Renders the verification template and hands it straight to a transport.
///
/// Two dependencies, and the split between them is the point: the template service owns WHAT the
/// message says (a database row, editable without a deploy), and <c>IEmailSender</c> owns how it
/// leaves the building. Neither knows there is no user behind this send, which is the one thing
/// that stops it going through the notification hub — see <see cref="IVerificationCodeSender"/>.
/// </summary>
public class VerificationCodeSender : IVerificationCodeSender
{
    private readonly INotificationTemplateService _templates;
    private readonly IEmailSender _email;
    private readonly IHostEnvironment _environment;
    private readonly AppConfiguration _configuration;
    private readonly ILogger<VerificationCodeSender> _logger;

    public VerificationCodeSender(
        INotificationTemplateService templates,
        IEmailSender email,
        IHostEnvironment environment,
        ILogger<VerificationCodeSender> logger,
        AppConfiguration configuration)
    {
        _templates = templates;
        _email = email;
        _environment = environment;
        _logger = logger;
        _configuration = configuration;
    }

    /// <summary>
    /// True in Development even with no ACS connection string. See <see cref="DeliverAsync"/> for
    /// what actually happens to the message then — and why the alternative is worse.
    /// </summary>
    private bool CanUseLogTransport => (!_email.IsConfigured || _configuration.Email.DevMode) && _environment.IsDevelopment();

    public bool IsChannelAvailable(VerificationChannel channel) => channel switch
    {
        VerificationChannel.Email => _email.IsConfigured || CanUseLogTransport,

        // Hard false, mirroring SmsChannel. There is no operator account and no client, so a
        // config flag here would only be a way to promise a channel that then fails every send.
        // Phone verification goes live when that class gains a client — this line follows.
        VerificationChannel.Phone => false,

        _ => false,
    };

    public async Task<VerificationDispatchResult> SendAsync(
        VerificationChannel channel,
        string destination,
        string code,
        int expiryMinutes,
        CancellationToken cancellationToken = default)
    {
        if (!IsChannelAvailable(channel))
        {
            return VerificationDispatchResult.ChannelUnavailable(
                channel == VerificationChannel.Phone
                    ? "No SMS provider is configured."
                    : "No email provider is configured.");
        }

        // Only email gets past the availability check above, so from here down this method is the
        // email path and says so. When SmsChannel gains an operator client, this becomes a switch
        // over the channel — and the template row already carries the SMS body it will need.
        const NotificationChannel notificationChannel = NotificationChannel.Email;

        var rendered = await _templates.RenderForChannelsAsync(
            NotificationTemplateKeys.AccountVerificationCode,
            NotificationChannelFlags.Email,
            new Dictionary<string, object>
            {
                ["code"] = code,
                ["expiryMinutes"] = expiryMinutes,
            },
            cancellationToken);

        // Absent means the template row is missing or says nothing on this channel. For a routine
        // notification the orchestrator reads that as a deliberate skip; here it is a fault, because
        // ACCOUNT_VERIFICATION_CODE ships in a migration and registration cannot work without it.
        if (!rendered.TryGetValue(notificationChannel, out var content) || !content.IsSuccess)
        {
            _logger.LogError(
                "Verification template {TemplateKey} produced nothing for {Channel}: {Error}",
                NotificationTemplateKeys.AccountVerificationCode,
                notificationChannel,
                content?.ErrorMessage ?? "no body for this channel");

            return VerificationDispatchResult.Failed("The verification message could not be rendered.");
        }

        var subject = string.IsNullOrWhiteSpace(content.Subject)
            ? "Your SkillOS verification code"
            : content.Subject;

        return await DeliverAsync(channel, destination, code, subject, content.Content!, cancellationToken);
    }

    /// <summary>
    /// Hands the rendered message to ACS — or, in Development with no ACS configured, to the log.
    ///
    /// That fallback is not a convenience. A fresh checkout has no <c>Email:ConnectionString</c>,
    /// so without it the first thing a new contributor can do with this repo is fail to create an
    /// account: the email channel reports itself unavailable, the send endpoint answers VERIF_005,
    /// and registration is unreachable until somebody provisions an Azure resource. What people do
    /// instead is add a temporary <c>Console.WriteLine</c> of the code, and temporary lines like
    /// that are how a live secret ends up in a production log. This is that line, written once,
    /// gated on <c>IsDevelopment</c>, and shouted about at Warning so it cannot be mistaken for
    /// normal operation.
    ///
    /// The gate is the environment and not a setting on purpose. A setting can be turned on in
    /// production by a copied config file; <c>ASPNETCORE_ENVIRONMENT=Development</c> in production
    /// is a much louder mistake, and one that already breaks other things first.
    /// </summary>
    private async Task<VerificationDispatchResult> DeliverAsync(
        VerificationChannel channel,
        string destination,
        string code,
        string subject,
        string body,
        CancellationToken cancellationToken)
    {
        if (CanUseLogTransport)
        {
            _logger.LogWarning(
                "DEVELOPMENT ONLY — email delivery intercepted by log transport (DevMode={DevMode}, Configured={IsConfigured}). Code for {Destination} is {Code}.",
                _configuration.Email.DevMode, _email.IsConfigured, destination, code);

            return VerificationDispatchResult.Delivered("development-log-transport");
        }

        try
        {
            var messageId = await _email.SendAsync(destination, toName: null, subject, body, cancellationToken: cancellationToken);
            return VerificationDispatchResult.Delivered(messageId);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            // The destination is logged and the code never is — outside the Development branch
            // above, which exists precisely because there is nowhere else for it to go. A log line
            // carrying a live code makes every log reader a person who can finish somebody else's
            // signup.
            _logger.LogError(ex, "Verification code delivery to {Destination} failed on {Channel}.",
                destination, channel);

            return VerificationDispatchResult.Failed("The verification message could not be sent.");
        }
    }
}
