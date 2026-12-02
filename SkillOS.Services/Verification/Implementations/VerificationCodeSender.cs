using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Services.Configuration;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Verification.Interfaces;
using SkillOS.Services.Verification.Models;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Verification.Implementations;

/// <summary>Renders the verification template and sends it directly (there is no user for the hub yet).</summary>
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

    /// <summary>Also true in Development without ACS: the code goes to the log instead (see DeliverAsync).</summary>
    private bool CanUseLogTransport => (!_email.IsConfigured || _configuration.Email.DevMode) && _environment.IsDevelopment();

    public bool IsChannelAvailable(VerificationChannel channel) => channel switch
    {
        VerificationChannel.Email => _email.IsConfigured || CanUseLogTransport,

        // Hard false, like SmsChannel: no operator client yet.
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

        // Email only for now; becomes a switch over channel when SMS gets a client.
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

        // The template ships in a migration, so its absence is a fault here, not a skip.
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
            ? "Your Techlearns verification code"
            : content.Subject;

        return await DeliverAsync(channel, destination, code, subject, content.Content!, cancellationToken);
    }

    /// <summary>
    /// Sends via ACS, or in Development with no ACS logs the message at Warning so local signup works.
    /// Gated on the environment, not a setting, so a copied config file can't enable it in production.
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
            _logger.LogInformation(
                "Verification code email accepted by ACS for {Destination} (Operation/Message ID: {MessageId}).",
                destination, messageId);
            return VerificationDispatchResult.Delivered(messageId);
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            // Log the destination, never the code.
            _logger.LogError(ex, "Verification code delivery to {Destination} failed on {Channel}.",
                destination, channel);

            return VerificationDispatchResult.Failed("The verification message could not be sent.");
        }
    }
}
