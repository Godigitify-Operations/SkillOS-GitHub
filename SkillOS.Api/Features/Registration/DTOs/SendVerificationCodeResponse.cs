using System;

namespace SkillOS.Api.Features.Registration.DTOs;

/// <summary>
/// What the client is told after a code goes out. Note what is absent: the code.
/// </summary>
public class SendVerificationCodeResponse
{
    /// <summary>Drives the countdown in the OTP dialog, so the UI does not have to guess the policy.</summary>
    public DateTime ExpiresAt { get; set; }

    /// <summary>
    /// When Resend becomes usable. Sent so the button can disable itself rather than let the user
    /// press it into a 400 — the cooldown is a server rule, and a client that has to hard-code it
    /// is a client that drifts out of step the moment the setting changes.
    /// </summary>
    public DateTime ResendAvailableAt { get; set; }
}
