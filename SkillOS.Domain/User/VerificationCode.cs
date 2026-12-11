using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.User;

/// <summary>
/// A six-digit code issued to an address before any user exists (see docs/registration.md).
/// The row id is the verification token the register call presents — so it is a v4 Guid from the
/// crypto RNG, not CreateVersion7, whose timestamp would give away half the value. The code is
/// stored PBKDF2-hashed.
/// </summary>
[Table("tbl_verification_codes")]
public class VerificationCode : AuditableGuidBase
{
    public VerificationChannel Channel { get; set; }

    public VerificationPurpose Purpose { get; set; } = VerificationPurpose.Registration;

    /// <summary>Normalized on write (lowercased email, bare digits), so register can compare with ==.</summary>
    public string Destination { get; set; } = string.Empty;

    public string CodeHash { get; set; } = string.Empty;
    public string CodeSalt { get; set; } = string.Empty;

    /// <summary>Minutes while it is a code to type; extended once verified, while the form is finished.</summary>
    public DateTime ExpiresAt { get; set; }

    /// <summary>Wrong guesses so far. The cap, not the length, is what makes six digits safe.</summary>
    public int AttemptCount { get; set; }

    public DateTime? VerifiedAt { get; set; }

    /// <summary>Set when an account is created with it, so one proof can't be replayed.</summary>
    public DateTime? ConsumedAt { get; set; }

    /// <summary>OAuth provider that verified this email ("google", "github"), or null for code verification.</summary>
    public string? Provider { get; set; }

    public override string? GetEntityName() => $"{Channel}:{Destination}";
}
