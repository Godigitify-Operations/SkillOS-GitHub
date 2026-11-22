using System;

namespace SkillOS.Api.Features.Registration.DTOs;

/// <summary>Never contains the code.</summary>
public class SendVerificationCodeResponse
{
    public DateTime ExpiresAt { get; set; }

    /// <summary>When Resend becomes available, so the client doesn't hard-code the cooldown.</summary>
    public DateTime ResendAvailableAt { get; set; }
}
