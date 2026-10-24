namespace SkillOS.Domain.Enum;

/// <summary>
/// A way of reaching someone. One value per <c>INotificationChannel</c> implementation.
///
/// The integer values are persisted on <c>NotificationLog.Channel</c> and are the key the delivery
/// history is grouped by, so they are as permanent as <see cref="MenuTypes"/> — never renumber an
/// existing member. Add new members at the end.
///
/// Distinct from <see cref="NotificationChannelFlags"/>: this names ONE channel and is what a log
/// row and a channel implementation each carry, while the flags enum names a SET and is what a
/// caller asks for. Keeping them apart is what stops a single-channel field from silently holding
/// a combination that no delivery record could ever represent.
/// </summary>
public enum NotificationChannel
{
    InApp = 1,
    WhatsApp = 2,
    Sms = 3,
    Email = 4,
    Push = 5,
}
