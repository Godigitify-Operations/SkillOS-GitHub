using SkillOS.Domain.Enum;
using SkillOS.Services.Verification.Models;

namespace SkillOS.Services.Verification.Interfaces;

/// <summary>
/// Sends a one-time code to an address with no user behind it. Not INotificationHubService, which is
/// keyed by UserId; the wording still comes from a NotificationTemplate row.
/// </summary>
public interface IVerificationCodeSender
{
    /// <summary>Checked before a code is generated.</summary>
    bool IsChannelAvailable(VerificationChannel channel);

    /// <summary>Renders ACCOUNT_VERIFICATION_CODE and sends it. Never throws for a delivery problem.</summary>
    Task<VerificationDispatchResult> SendAsync(
        VerificationChannel channel,
        string destination,
        string code,
        int expiryMinutes,
        CancellationToken cancellationToken = default);
}
