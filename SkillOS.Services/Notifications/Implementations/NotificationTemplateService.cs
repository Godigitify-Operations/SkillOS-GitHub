using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>Loads a template and renders each requested channel from it.</summary>
public class NotificationTemplateService : INotificationTemplateService
{
    private readonly INotificationTemplateRepository _templates;
    private readonly ILiquidRenderer _renderer;
    private readonly AppConfiguration _configuration;
    private readonly ILogger<NotificationTemplateService> _logger;

    public NotificationTemplateService(
        INotificationTemplateRepository templates,
        ILiquidRenderer renderer,
        AppConfiguration configuration,
        ILogger<NotificationTemplateService> logger)
    {
        _templates = templates;
        _renderer = renderer;
        _configuration = configuration;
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
            // Empty, not an exception: every channel then reports as skipped.
            _logger.LogError("Notification template {TemplateKey} not found or inactive.", templateKey);
            return rendered;
        }

        var mergedValues = new Dictionary<string, object>(values);
        if (!mergedValues.ContainsKey("brandAssetsUrl"))
        {
            var brandAssetsUrl = _configuration.Email.BrandAssetsUrl?.TrimEnd('/');
            if (string.IsNullOrWhiteSpace(brandAssetsUrl) && !string.IsNullOrWhiteSpace(_configuration.SiteUrl))
            {
                brandAssetsUrl = $"{_configuration.SiteUrl.TrimEnd('/')}/brand";
            }

            if (!string.IsNullOrWhiteSpace(brandAssetsUrl))
            {
                mergedValues["brandAssetsUrl"] = brandAssetsUrl;
            }
        }

        foreach (var channel in Expand(channels))
        {
            var result = await RenderOneAsync(template, channel, mergedValues, cancellationToken);

            // Absent = the template has no body for this channel (skip); present-and-failed = broken (failure).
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
        // Only SMS and WhatsApp have one.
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

                // A failed subject isn't fatal; the email still says what it needs to.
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

                // Not approved is a skip: the operator would reject it.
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

    /// <summary>Explicit mapping, never a cast: the flag and channel enums use different numbers.</summary>
    internal static IEnumerable<NotificationChannel> Expand(NotificationChannelFlags flags)
    {
        if (flags.HasFlag(NotificationChannelFlags.InApp)) yield return NotificationChannel.InApp;
        if (flags.HasFlag(NotificationChannelFlags.Email)) yield return NotificationChannel.Email;
        if (flags.HasFlag(NotificationChannelFlags.Sms)) yield return NotificationChannel.Sms;
        if (flags.HasFlag(NotificationChannelFlags.WhatsApp)) yield return NotificationChannel.WhatsApp;
        if (flags.HasFlag(NotificationChannelFlags.Push)) yield return NotificationChannel.Push;
    }
}
