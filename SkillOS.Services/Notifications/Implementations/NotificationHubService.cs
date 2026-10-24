using SkillOS.Domain.Enum;
using SkillOS.Domain.Notification;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Notifications.Interfaces;
using SkillOS.Services.Notifications.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace SkillOS.Services.Notifications.Implementations;

/// <summary>
/// The entry point: resolve the recipient, apply their preferences, deliver, record what happened.
///
/// Policy lives here and mechanism lives in the orchestrator. The split is what lets you test "does
/// an opted-out user get an email" without a single provider, and "do five channels run in
/// parallel" without a database.
/// </summary>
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
        // One id per send, written to every row it produces. This is what makes "did we reach them
        // at all" answerable later — see NotificationLog.GroupId.
        var groupId = Guid.CreateVersion7();
        request.CorrelationId ??= groupId.ToString();

        var recipient = request.Recipient ?? await ResolveRecipientAsync(request.UserId, cancellationToken);
        if (recipient is null)
        {
            // No user, nothing to send, and nothing worth writing a history row about.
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

        // Sequential. See INotificationHubService for why — providers rate-limit, and this runs
        // where throughput matters more than latency.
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
    /// Narrows the requested channels to the ones this user still accepts.
    ///
    /// Only ever removes. A preference cannot add a channel the caller did not ask for — the
    /// calling feature knows what kind of message this is and the user does not, so "notify me by
    /// SMS" must not turn a routine notice into a text message.
    ///
    /// Resolution is most-specific-first: a row for this template beats the account-wide row.
    /// No row at all means everything stays enabled — see UserNotificationPreference for why
    /// absence is consent.
    /// </summary>
    private async Task<NotificationChannelFlags> ApplyPreferencesAsync(
        NotificationRequest request,
        CancellationToken cancellationToken)
    {
        // Urgent ignores preferences entirely. You cannot opt out of a password reset or a security
        // alert, and a system that lets you is one support ticket away from an account nobody can
        // recover.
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
    /// One history row per channel, written after delivery.
    ///
    /// After, not before: the alternative is writing Pending rows first and updating them, which
    /// doubles the writes and leaves permanent Pending rows behind whenever the process dies
    /// mid-send. The cost is that a crash between sending and recording loses the record of a
    /// message that did go out — the right trade while delivery is synchronous and fast, and the
    /// thing to revisit if this ever moves behind a queue.
    ///
    /// Skipped channels are NOT recorded. A row saying "we deliberately did not send this" for
    /// every disabled channel on every notification would quickly outnumber the real ones.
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
            // Swallowed on purpose. The messages have already gone out; throwing here would report
            // a failed notification the recipient has already received, and would roll a caller's
            // surrounding transaction back over a bookkeeping problem. Logged at Error because
            // losing the audit trail still needs looking at.
            _logger.LogError(ex, "Notification {GroupId} was delivered but its history could not be written.", groupId);
        }
    }
}
