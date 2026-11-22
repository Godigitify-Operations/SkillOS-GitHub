namespace SkillOS.Domain.Enum;

/// <summary>
/// Where a one-time code is sent. Persisted — never renumber. Separate from NotificationChannel
/// because in-app, push and WhatsApp need an account that doesn't exist yet at registration.
/// </summary>
public enum VerificationChannel
{
    Email = 1,
    Phone = 2,
}

/// <summary>
/// What a code may be spent on, so a code issued for one flow (e.g. password reset) can't be
/// redeemed as proof of address at registration.
/// </summary>
public enum VerificationPurpose
{
    Registration = 1,
    PasswordReset = 2,
}
