namespace SkillOS.Domain.Enum;

/// <summary>
/// Where one notification got to on one channel. Persisted on <c>NotificationLog</c> — do not
/// renumber.
///
/// The distinction that matters: <see cref="Sent"/> means a provider accepted it, and that is all
/// we can ever know synchronously. <see cref="Delivered"/> and <see cref="Read"/> only ever arrive
/// later, from a provider webhook or from the app itself, and for some channels never arrive at
/// all — email delivery is not reported, and only InApp can report a read. Treating "sent" as
/// "received" is the mistake this enum exists to make hard.
/// </summary>
public enum NotificationStatus
{
    /// <summary>Created but not yet handed to a provider — scheduled, queued, or mid-retry.</summary>
    Pending = 0,

    /// <summary>A provider accepted it. Says nothing about whether it arrived.</summary>
    Sent = 1,

    /// <summary>A provider confirmed it reached the recipient. Asynchronous, and not every channel reports it.</summary>
    Delivered = 2,

    Read = 3,
    Failed = 4,
    Cancelled = 5,
}
