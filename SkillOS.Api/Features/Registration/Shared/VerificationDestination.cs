using System.Security.Cryptography;
using System.Text.RegularExpressions;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Registration.Shared;

/// <summary>
/// Turning what somebody typed into the exact string the database compares on, and minting the
/// codes sent to it.
///
/// Both halves are here because both are only ever correct when every caller agrees. Three handlers
/// touch a destination — send, verify, register — and the whole flow rests on them producing
/// byte-identical strings: a code sent to <c>Priya@Example.com</c> and a registration submitted as
/// <c>priya@example.com</c> must be the same address, or verification silently proves nothing about
/// the account being created.
/// </summary>
public static class VerificationDestination
{
    private static readonly Regex PhoneNoise = new(@"[\s\-().]", RegexOptions.Compiled);

    /// <summary>
    /// Lowercase and trim. Nothing cleverer: the local part of an address is case-sensitive per
    /// RFC 5321 and no mail provider anybody uses actually treats it that way, while
    /// "helpful" normalization (stripping Gmail dots, cutting <c>+tags</c>) decides that two
    /// addresses a user considers separate are one — and quietly blocks the second signup.
    /// </summary>
    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    /// <summary>
    /// Strips the punctuation people type in phone numbers and keeps the rest, <c>+</c> included.
    ///
    /// Deliberately NOT converted to E.164. That needs a country to assume, and the product is for
    /// international learners — assuming one turns a valid foreign number into a different valid
    /// number. So <c>+91 98765 43210</c> and <c>+919876543210</c> unify, and <c>9876543210</c>
    /// stays its own string. The cost is that the same person could verify a number twice in two
    /// formats, which is harmless; the alternative cost is registering the wrong number.
    /// </summary>
    public static string NormalizePhone(string phone) => PhoneNoise.Replace(phone.Trim(), string.Empty);

    public static string Normalize(VerificationChannel channel, string destination) =>
        channel == VerificationChannel.Email ? NormalizeEmail(destination) : NormalizePhone(destination);

    /// <summary>
    /// Six digits from the cryptographic RNG, leading zeros kept.
    ///
    /// <c>RandomNumberGenerator</c> rather than <c>Random</c>: a code drawn from a
    /// seeded PRNG is predictable from earlier codes, which turns "guess the code" into "watch the
    /// sequence". The <c>D6</c> format matters as much as the source — <c>000482</c> is a valid
    /// code, and an integer that renders as <c>482</c> is one the user cannot type back.
    /// </summary>
    public static string GenerateCode() =>
        RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    /// <summary>What to call the channel in a user-facing message.</summary>
    public static string Describe(VerificationChannel channel) =>
        channel == VerificationChannel.Email ? "email address" : "mobile number";
}
