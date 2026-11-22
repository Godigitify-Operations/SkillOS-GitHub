using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>Resolves the recipient, applies preferences, delivers, and records history.</summary>
public class NotificationHubService : INotificationHubService
{
    private readonly IUserRepository _users;
    private readonly IUserNotificationPreferenceRepository _preferences;
    private readonly INotificationLogRepository _logs;
    private readonly INotificationChannelOrchestrator _orchestrator;
    private readonly ILogger<NotificationHubService> _logger;

    public NotificationHubService(
        IUserRepository users,
        IUserNotificationPreferenceRepository preferences,
        INotificationLogRepository logs,
        INotificationChannelOrchestrator orchestrator,
        ILogger<NotificationHubService> logger)
    {
        _users = users;
        _preferences = preferences;
        _logs = logs;
        _orchestrator = orchestrator;
        _logger = logger;
    }

    public async Task<NotificationResult> SendAsync(
        NotificationRequest request,
        CancellationToken cancellationToken = default)
    {
        var groupId = Guid.CreateVersion7();
        request.CorrelationId ??= groupId.ToString();

        var recipient = request.Recipient ?? await ResolveRecipientAsync(request.UserId, cancellationToken);
        if (recipient is null)
        {
            _logger.LogWarning("Notification {TemplateKey} skipped: user {UserId} not found or inactive.",
                request.TemplateKey, request.UserId);
            return NotificationResult.Failure(groupId, "Recipient not found.");
        }

        var allowed = await ApplyPreferencesAsync(request, cancellationToken);
        if (allowed == NotificationChannelFlags.None)
        {
            _logger.LogInformation("Notification {TemplateKey} suppressed for {UserId}: all channels opted out.",
                request.TemplateKey, request.UserId);
            return NotificationResult.Success(groupId, []);
        }

        request.Channels = allowed;

        var results = await _orchestrator.DeliverAsync(request, recipient, groupId, cancellationToken);

        await RecordAsync(request, recipient, groupId, results, cancellationToken);

        return NotificationResult.Success(groupId, results);
    }

    public async Task<IReadOnlyList<NotificationResult>> SendManyAsync(
        IEnumerable<NotificationRequest> requests,
        CancellationToken cancellationToken = default)
    {
        var results = new List<NotificationResult>();

        // Sequential: providers rate-limit.
        foreach (var request in requests)
        {
            cancellationToken.ThrowIfCancellationRequested();
            results.Add(await SendAsync(request, cancellationToken));
        }

        return results;
    }

    private async Task<RecipientInfo?> ResolveRecipientAsync(Guid userId, CancellationToken cancellationToken)
    {
        var user = await _users.Get()
            .AsNoTracking()
            .Where(u => u.Id == userId && u.IsActive)
            .Select(u => new RecipientInfo
            {
                UserId = u.Id,
                DisplayName = u.UserName,
                Email = u.Email,
                Phone = u.Phone,
                LanguageCode = u.LanguageCode,
            })
            .FirstOrDefaultAsync(cancellationToken);

        return user;
    }

    /// <summary>
    /// Narrows the requested channels to those the user accepts — never adds one. A template-specific
    /// row beats the account-wide row; no row means all channels.
    /// </summary>
    private async Task<NotificationChannelFlags> ApplyPreferencesAsync(
        NotificationRequest request,
        CancellationToken cancellationToken)
    {
        // Urgent bypasses preferences: you can't opt out of a password reset.
        if (request.Priority == NotificationPriority.Urgent)
        {
            return request.Channels;
        }

        var rows = await _preferences.Get()
            .AsNoTracking()
            .Where(p => p.UserId == request.UserId
                && (p.TemplateKey == null || p.TemplateKey == request.TemplateKey))
            .ToListAsync(cancellationToken);

        var preference = rows.FirstOrDefault(p => p.TemplateKey == request.TemplateKey)
            ?? rows.FirstOrDefault(p => p.TemplateKey == null);

        if (preference is null)
        {
            return request.Channels;
        }

        var allowed = request.Channels;
        if (!preference.EnableInApp) allowed &= ~NotificationChannelFlags.InApp;
        if (!preference.EnableEmail) allowed &= ~NotificationChannelFlags.Email;
        if (!preference.EnableSms) allowed &= ~NotificationChannelFlags.Sms;
        if (!preference.EnableWhatsApp) allowed &= ~NotificationChannelFlags.WhatsApp;
        if (!preference.EnablePush) allowed &= ~NotificationChannelFlags.Push;

        return allowed;
    }

    /// <summary>
    /// One history row per channel, written after delivery (writing Pending rows first leaves orphans
    /// when the process dies). Skipped channels are not recorded.
    /// </summary>
    private async Task RecordAsync(
        NotificationRequest request,
        RecipientInfo recipient,
        Guid groupId,
        IReadOnlyList<ChannelDeliveryResult> results,
        CancellationToken cancellationToken)
    {
        var rows = results
            .Where(r => !r.IsSkipped)
            .Select(r => new NotificationLog
            {
                Id = Guid.CreateVersion7(),
                GroupId = groupId,
                UserId = recipient.UserId,
                Channel = r.Channel,
                Status = r.IsSuccess ? NotificationStatus.Sent : NotificationStatus.Failed,
                Priority = request.Priority,
                TemplateKey = request.TemplateKey,
                Title = r.Title,
                Message = r.Content,
                Data = request.Data,
                ExternalMessageId = r.MessageId,
                ErrorCode = r.ErrorCode,
                ErrorMessage = r.ErrorMessage,
                CorrelationId = request.CorrelationId,
            })
            .ToList();

        if (rows.Count == 0)
        {
            return;
        }

        try
        {
            await _logs.BulkAddAsync(rows, cancellationToken);
            await _logs.SaveChangesAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            // Swallowed: the messages already went out, and throwing would roll back the caller's work.
            _logger.LogError(ex, "Notification {GroupId} was delivered but its history could not be written.", groupId);
        }
    }
}
