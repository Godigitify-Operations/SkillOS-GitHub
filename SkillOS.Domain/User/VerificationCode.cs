using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using System.ComponentModel.DataAnnotations.Schema;

namespace SkillOS.Domain.User;

/// <summary>
/// One six-digit code, issued to one address, before there is a user to attach it to.
///
/// This is what makes self-service registration possible at all. The rest of the system reaches
/// people through <c>INotificationHubService</c>, which starts from a <c>UserId</c> — and at
/// registration there is no user yet, only an address somebody typed. So proof-of-address has to
/// live in a row keyed by the address itself, and the account is created afterwards from rows that
/// already say "this mailbox answered".
///
/// ## The row id IS the verification token
///
/// A successful verify hands <see cref="AuditableGuidBase.Id"/> back to the client, and the
/// register call presents it. There is no second token table because there is nothing a second
/// table would hold that this row does not: the destination it proves, when it stops counting, and
/// whether it has already been spent.
///
/// The id is a <c>Guid.NewGuid()</c> (v4, from the crypto RNG) rather than the <c>CreateVersion7</c>
/// used elsewhere in this codebase. v7 embeds a millisecond timestamp, which is fine for a
/// database key and wrong for a bearer credential — it hands an attacker half the value.
///
/// ## Why the code is hashed
///
/// It is six digits. Anyone who can read this table can otherwise read a live code and complete
/// somebody else's signup, and "anyone who can read this table" includes a log shipper, a database
/// backup, and a support engineer. Hashed with the same PBKDF2 the passwords use, so there is one
/// implementation to get right.
/// </summary>
[Table("tbl_verification_codes")]
public class VerificationCode : AuditableGuidBase
{
    public VerificationChannel Channel { get; set; }

    public VerificationPurpose Purpose { get; set; } = VerificationPurpose.Registration;

    /// <summary>
    /// The address the code went to, already normalized — email lowercased, phone stripped of
    /// spaces and dashes. Normalizing on the way IN is what lets the register call compare with
    /// <c>==</c>: verifying <c>Priya@Example.com</c> and then registering <c>priya@example.com</c>
    /// has to be the same address, and a comparison that decides otherwise is a support ticket
    /// nobody can reproduce.
    /// </summary>
    public string Destination { get; set; } = string.Empty;

    public string CodeHash { get; set; } = string.Empty;
    public string CodeSalt { get; set; } = string.Empty;

    /// <summary>
    /// When this row stops being usable. What it is usable FOR changes at <see cref="VerifiedAt"/>:
    /// before, it is a code somebody has to type, and the window is short (minutes) because a live
    /// code sitting in a mailbox is the thing worth stealing. After, it is proof of address that
    /// the user still has to finish a form with, so verifying extends it.
    /// </summary>
    public DateTime ExpiresAt { get; set; }

    /// <summary>
    /// Wrong guesses so far. Six digits is a million possibilities; a few hundred requests would
    /// find one, so the cap is what makes a short code safe rather than the length.
    /// </summary>
    public int AttemptCount { get; set; }

    /// <summary>Null until the right code was submitted. Non-null is what the register call trusts.</summary>
    public DateTime? VerifiedAt { get; set; }

    /// <summary>
    /// Null until an account was created with it. Set so one verification cannot be replayed into
    /// several signups, and so an abandoned-then-resumed flow reads as "verify again" rather than
    /// silently reusing a proof from an hour ago.
    /// </summary>
    public DateTime? ConsumedAt { get; set; }

    public override string? GetEntityName() => $"{Channel}:{Destination}";
}
