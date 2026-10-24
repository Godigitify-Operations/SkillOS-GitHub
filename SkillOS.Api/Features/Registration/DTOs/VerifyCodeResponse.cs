using System;

namespace SkillOS.Api.Features.Registration.DTOs;

/// <summary>
/// Proof that one address answered, in a form the register call can present.
/// </summary>
public class VerifyCodeResponse
{
    /// <summary>
    /// The <c>VerificationCode</c> row id. Short-lived, single-use, and bound to the exact
    /// destination it proves — the register handler re-checks all three rather than trusting that
    /// possession of the token means anything on its own.
    /// </summary>
    public Guid VerificationToken { get; set; }

    /// <summary>When the token stops being accepted. The client should not cache it past this.</summary>
    public DateTime ExpiresAt { get; set; }
}
