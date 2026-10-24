namespace SkillOS.Domain.Notification;

/// <summary>
/// Template keys the code sends by name.
///
/// Most templates are rows an operator adds and edits without a deploy, and code never mentions
/// them. A key belongs here only when something in the codebase calls <c>SendAsync</c> with it —
/// then the constant is what keeps the seed in Persistance and the caller in Services referring to
/// the same string. A literal in each place compiles fine and fails at runtime, as an email that
/// silently never arrives.
/// </summary>
public static class NotificationTemplateKeys
{
    /// <summary>The one-time code that proves an address at registration.</summary>
    public const string AccountVerificationCode = "ACCOUNT_VERIFICATION_CODE";
}
