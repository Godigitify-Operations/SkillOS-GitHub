namespace SkillOS.Domain.Enum;

/// <summary>
/// The set of channels one notification should go out on — the whole point of the notification hub.
///
/// A caller says <c>Channels = NotificationChannelFlags.Email | NotificationChannelFlags.InApp</c>
/// once, and the orchestrator renders the right content for each and delivers them in parallel.
/// Without this, "email them and show it in the app" is two calls, two templates that drift apart,
/// and two places to remember when a third channel is added.
///
/// These values are powers of two and are NOT the same numbers as <see cref="NotificationChannel"/>
/// — they cannot be, because a flags enum needs each member to occupy its own bit. Converting
/// between the two goes through the orchestrator rather than a cast; a cast would compile and be
/// wrong (<c>Sms</c> is 3 there and 4 here).
///
/// Nothing persists these. They describe a request, and a request fans out into one
/// <c>NotificationLog</c> row per channel.
/// </summary>
[Flags]
public enum NotificationChannelFlags
{
    None = 0,

    /// <summary>Stored in the database and shown in the app's own notification list.</summary>
    InApp = 1,
    WhatsApp = 2,
    Sms = 4,
    Email = 8,
    Push = 16,

    // Named combinations, so the common intents read as intents rather than as bit arithmetic.

    All = InApp | WhatsApp | Sms | Email | Push,

    /// <summary>Everything with a provider behind it today. Push has no client yet.</summary>
    AllExceptPush = InApp | WhatsApp | Sms | Email,

    /// <summary>The two channels that cost nothing to send. Sensible default for routine notices.</summary>
    DigitalOnly = InApp | Email,

    /// <summary>Reaches a phone even with the app closed — for time-critical things only.</summary>
    MobileOnly = WhatsApp | Sms | Push,
}
