using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// Loads a template row and renders every requested channel from it.
///
/// The one place that knows a template has five bodies. Everything upstream deals in a template key
/// and a bag of values; everything downstream deals in a finished string.
/// </summary>
public class NotificationTemplateService : INotificationTemplateService
{
    private readonly INotificationTemplateRepository _templates;
    private readonly ILiquidRenderer _renderer;
    private readonly ILogger<NotificationTemplateService> _logger;

    public NotificationTemplateService(
        INotificationTemplateRepository templates,
        ILiquidRenderer renderer,
        ILogger<NotificationTemplateService> logger)
    {
        _templates = templates;
        _renderer = renderer;
        _logger = logger;
    }

    public async Task<IReadOnlyDictionary<NotificationChannel, RenderedTemplate>> RenderForChannelsAsync(
        string templateKey,
        NotificationChannelFlags channels,
        IDictionary<string, object> values,
        CancellationToken cancellationToken = default)
    {
        var rendered = new Dictionary<NotificationChannel, RenderedTemplate>();

        var template = await FindAsync(templateKey, cancellationToken);
        if (template is null)
        {
            // Empty rather than an exception. Every channel then reads as "no body", the
            // orchestrator skips them all, and the caller gets a result saying so — which is more
            // useful than a 500 halfway through a background job.
            _logger.LogError("Notification template {TemplateKey} not found or inactive.", templateKey);
            return rendered;
        }

        foreach (var channel in Expand(channels))
        {
            var result = await RenderOneAsync(template, channel, values, cancellationToken);

            // Only successful renders go in the dictionary. A channel the template says nothing on
            // is ABSENT, which the orchestrator reads as a skip; a channel whose template is broken
            // is present-and-failed, which it reads as a failure. Two different situations, and
            // conflating them either hides a broken template or alerts on a deliberate omission.
            if (result is not null)
            {
                rendered[channel] = result;
            }
        }

        return rendered;
    }

    public async Task<string?> GetProviderTemplateIdAsync(
        string templateKey,
        NotificationChannel channel,
        CancellationToken cancellationToken = default)
    {
        // Only the two regulated channels have one. Returning null for the rest is correct, not a
        // missing case.
        if (channel is not (NotificationChannel.Sms or NotificationChannel.WhatsApp))
        {
            return null;
        }

        var template = await FindAsync(templateKey, cancellationToken);
        if (template is null)
        {
            return null;
        }

        return channel == NotificationChannel.Sms
            ? template.SmsProviderTemplateId
            : template.WhatsAppProviderTemplateId;
    }

    private Task<NotificationTemplate?> FindAsync(string templateKey, CancellationToken cancellationToken) =>
        _templates.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.TemplateKey == templateKey && t.IsActive, cancellationToken);

    /// <summary>
    /// Renders one channel, or returns null when the template has nothing to say on it.
    ///
    /// The subject and body of an email are rendered as two separate templates rather than one,
    /// because they are two outputs — and rendering a subject through the same path means a
    /// placeholder works identically in both, which is what an author expects.
    /// </summary>
    private async Task<RenderedTemplate?> RenderOneAsync(
        NotificationTemplate template,
        NotificationChannel channel,
        IDictionary<string, object> values,
        CancellationToken cancellationToken)
    {
        switch (channel)
        {
            case NotificationChannel.Email:
            {
                if (string.IsNullOrWhiteSpace(template.EmailBody)) return null;

                var body = await _renderer.RenderAsync(template.EmailBody, values, cancellationToken);
                if (!body.IsSuccess) return body;

                var subject = await _renderer.RenderAsync(template.EmailSubject, values, cancellationToken);

                // A failed subject is not fatal. An email with a blank subject line still arrives
                // and still says what it needs to; refusing to send it does not.
                return RenderedTemplate.Success(body.Content!, subject.IsSuccess ? subject.Content : null);
            }

            case NotificationChannel.InApp:
            {
                if (string.IsNullOrWhiteSpace(template.InAppBody)) return null;

                var body = await _renderer.RenderAsync(template.InAppBody, values, cancellationToken);
                if (!body.IsSuccess) return body;

                var title = await _renderer.RenderAsync(template.InAppTitle, values, cancellationToken);
                return RenderedTemplate.Success(body.Content!, title: title.IsSuccess ? title.Content : null);
            }

            case NotificationChannel.Push:
            {
                if (string.IsNullOrWhiteSpace(template.PushBody)) return null;

                var body = await _renderer.RenderAsync(template.PushBody, values, cancellationToken);
                if (!body.IsSuccess) return body;

                var title = await _renderer.RenderAsync(template.PushTitle, values, cancellationToken);
                return RenderedTemplate.Success(body.Content!, title: title.IsSuccess ? title.Content : null);
            }

            case NotificationChannel.Sms:
            {
                if (string.IsNullOrWhiteSpace(template.SmsBody)) return null;

                // Not approved is a skip, not a failure. The operator would reject the send, and an
                // unapproved template is a paperwork state rather than a defect.
                if (!template.IsSmsApproved)
                {
                    _logger.LogDebug("SMS body for {TemplateKey} is not operator-approved; skipping.", template.TemplateKey);
                    return null;
                }

                return await _renderer.RenderAsync(template.SmsBody, values, cancellationToken);
            }

            case NotificationChannel.WhatsApp:
            {
                if (string.IsNullOrWhiteSpace(template.WhatsAppBody)) return null;

                if (!template.IsWhatsAppApproved)
                {
                    _logger.LogDebug("WhatsApp body for {TemplateKey} is not operator-approved; skipping.", template.TemplateKey);
                    return null;
                }

                return await _renderer.RenderAsync(template.WhatsAppBody, values, cancellationToken);
            }

            default:
                return null;
        }
    }

    /// <summary>
    /// Turns the flags a caller asked for into the individual channels they name.
    ///
    /// Explicit rather than a cast: the two enums cannot share values, because a flags enum needs
    /// one bit each while <see cref="NotificationChannel"/> is a dense sequence. A cast would
    /// compile and be quietly wrong.
    /// </summary>
    internal static IEnumerable<NotificationChannel> Expand(NotificationChannelFlags flags)
    {
        if (flags.HasFlag(NotificationChannelFlags.InApp)) yield return NotificationChannel.InApp;
        if (flags.HasFlag(NotificationChannelFlags.Email)) yield return NotificationChannel.Email;
        if (flags.HasFlag(NotificationChannelFlags.Sms)) yield return NotificationChannel.Sms;
        if (flags.HasFlag(NotificationChannelFlags.WhatsApp)) yield return NotificationChannel.WhatsApp;
        if (flags.HasFlag(NotificationChannelFlags.Push)) yield return NotificationChannel.Push;
    }
}
