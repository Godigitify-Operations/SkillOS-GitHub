namespace SkillOS.Domain.Enum;

/// <summary>
/// One delivery channel. Persisted on NotificationLog.Channel — never renumber; add at the end.
/// For a set of channels use <see cref="NotificationChannelFlags"/>.
/// </summary>
public enum NotificationChannel
{
    InApp = 1,
    WhatsApp = 2,
    Sms = 3,
    Email = 4,
    Push = 5,
}
