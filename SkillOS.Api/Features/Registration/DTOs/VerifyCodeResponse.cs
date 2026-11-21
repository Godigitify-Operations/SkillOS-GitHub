using System;

namespace SkillOS.Api.Features.Registration.DTOs;

public class VerifyCodeResponse
{
    /// <summary>The VerificationCode row id: short-lived, single-use and bound to one destination.</summary>
    public Guid VerificationToken { get; set; }

    public DateTime ExpiresAt { get; set; }
}
