using System.Security.Cryptography;
using System.Text.RegularExpressions;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Registration.Shared;

/// <summary>
/// Normalizes destinations and mints codes. Send, verify and register must produce byte-identical
/// strings, so they all go through here.
/// </summary>
public static class VerificationDestination
{
    private static readonly Regex PhoneNoise = new(@"[\s\-().]", RegexOptions.Compiled);

    /// <summary>Lowercase and trim only — no Gmail dot or +tag stripping, which would merge addresses users consider separate.</summary>
    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    /// <summary>
    /// Strips typed punctuation and keeps +. Not converted to E.164: that needs an assumed country, and
    /// learners are international.
    /// </summary>
    public static string NormalizePhone(string phone) => PhoneNoise.Replace(phone.Trim(), string.Empty);

    public static string Normalize(VerificationChannel channel, string destination) =>
        channel == VerificationChannel.Email ? NormalizeEmail(destination) : NormalizePhone(destination);

    /// <summary>Six digits from the crypto RNG, zero-padded (000482 is a valid code).</summary>
    public static string GenerateCode() =>
        RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    public static string Describe(VerificationChannel channel) =>
        channel == VerificationChannel.Email ? "email address" : "mobile number";
}
