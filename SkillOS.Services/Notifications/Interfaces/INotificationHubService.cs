using SkillOS.Services.Notifications.Models;

namespace SkillOS.Services.Notifications.Interfaces;

/// <summary>
/// The one entry point. Everything that wants to notify somebody calls this and nothing else.
///
/// It resolves the recipient, applies that user's channel preferences, hands off to the
/// orchestrator, and records one history row per channel. A caller supplies a template key and some
/// values, and never learns that email exists.
/// </summary>
public interface INotificationHubService
{
    Task<NotificationResult> SendAsync(
        NotificationRequest request,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// The same thing for many recipients, one after another rather than all at once.
    ///
    /// Sequential on purpose: a hundred concurrent sends is a hundred concurrent provider calls and
    /// a rate-limit ban. This is meant to run on a Hangfire worker, where total throughput matters
    /// and wall-clock latency does not.
    /// </summary>
    Task<IReadOnlyList<NotificationResult>> SendManyAsync(
        IEnumerable<NotificationRequest> requests,
        CancellationToken cancellationToken = default);
}
