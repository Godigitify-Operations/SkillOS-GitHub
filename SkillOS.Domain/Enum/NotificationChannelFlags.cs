namespace SkillOS.Domain.Enum;

/// <summary>
/// The set of channels one send goes out on. Not the same numbers as
/// <see cref="NotificationChannel"/> — convert through the orchestrator, never by cast.
/// </summary>
[Flags]
public enum NotificationChannelFlags
{
    None = 0,

    InApp = 1,
    WhatsApp = 2,
    Sms = 4,
    Email = 8,
    Push = 16,

    All = InApp | WhatsApp | Sms | Email | Push,

    /// <summary>Every channel with a provider today; Push has no client yet.</summary>
    AllExceptPush = InApp | WhatsApp | Sms | Email,

    DigitalOnly = InApp | Email,

    MobileOnly = WhatsApp | Sms | Push,
}
