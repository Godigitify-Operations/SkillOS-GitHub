using SkillOS.Domain.Enum;
using SkillOS.Services.Verification.Models;

namespace SkillOS.Services.Verification.Interfaces;

/// <summary>
/// Gets a one-time code to an address that does not belong to a user yet.
///
/// ## Why this is not <c>INotificationHubService</c>
///
/// The hub is the one entry point for notifying *somebody*, and it is built around that word:
/// <c>NotificationRequest</c> starts from a <c>UserId</c>, the recipient is resolved from the user
/// record, preferences are looked up per user, and every history row carries a foreign key to
/// <c>tbl_Users</c>. A registration code has none of that — there is no user, by definition, until
/// the code has already done its job.
///
/// Routing it through the hub anyway would mean a nullable recipient, a nullable foreign key on
/// every notification log row, and a preferences lookup for an account that does not exist — three
/// permanent holes in a model that is currently airtight, to carry traffic that also bypasses the
/// only policy the hub adds (an <c>Urgent</c> notification ignores preferences, which is exactly
/// what a verification code would have to be).
///
/// What it DOES keep is the part worth keeping: the wording still lives in a
/// <c>NotificationTemplate</c> row, rendered through the same Liquid engine, so changing what the
/// email says is still an edit rather than a deploy. Only the delivery step is direct.
/// </summary>
public interface IVerificationCodeSender
{
    /// <summary>
    /// True when there is any transport at all behind this channel. Checked before a code is
    /// generated, so an unavailable channel costs a row and a stored secret it will never spend.
    /// </summary>
    bool IsChannelAvailable(VerificationChannel channel);

    /// <summary>
    /// Renders <c>ACCOUNT_VERIFICATION_CODE</c> for the channel and hands it to the transport.
    ///
    /// Never throws for a delivery problem — a provider being down is a result, not an exception,
    /// so the caller can answer the request rather than return a 500.
    /// </summary>
    Task<VerificationDispatchResult> SendAsync(
        VerificationChannel channel,
        string destination,
        string code,
        int expiryMinutes,
        CancellationToken cancellationToken = default);
}
