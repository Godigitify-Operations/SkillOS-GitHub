namespace SkillOS.Domain.Enum;

/// <summary>
/// Where a one-time code is sent. Persisted on <c>VerificationCode.Channel</c>, so the integers are
/// permanent — add members at the end, never renumber.
///
/// Deliberately NOT <see cref="NotificationChannel"/>. That enum names every way the notification
/// hub can reach somebody, including three (in-app, push, WhatsApp) that cannot carry a
/// registration code because they need an account that does not exist yet. A separate, smaller
/// enum makes the unreachable cases unrepresentable instead of leaving them to a runtime check.
/// </summary>
public enum VerificationChannel
{
    Email = 1,
    Phone = 2,
}

/// <summary>
/// What a code may be spent on.
///
/// One member today, and the column exists anyway: the moment a second flow issues codes from this
/// table — password reset is the obvious one — a code mailed for that flow must not be redeemable
/// as proof of address at registration. Without this column that check has nothing to compare, and
/// the person adding password reset has to notice the hole rather than trip over a closed door.
/// </summary>
public enum VerificationPurpose
{
    Registration = 1,
    PasswordReset = 2,
}
