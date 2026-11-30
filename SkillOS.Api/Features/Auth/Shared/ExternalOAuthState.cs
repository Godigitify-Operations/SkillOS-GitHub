using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using SkillOS.Services.Configuration;

namespace SkillOS.Api.Features.Auth.Shared;

/// <summary>
/// The OAuth state: an HMAC over mode, nonce and issue time, so no server-side storage is needed.
/// It proves the API minted the state and that the mode wasn't changed; the web app's httpOnly
/// cookie proves it belongs to this browser — both checks are needed. The key is derived from
/// JwtSettings:SecretKey with a fixed per-provider label, so it is never the token-signing key itself
/// and cannot be replayed across providers.
/// </summary>
public static class ExternalOAuthState
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(15);

    /// <summary>Format <c>{mode}.{nonce}.{issuedAt}.{mac}</c>, base64url without padding.</summary>
    public static string Issue(ExternalAuthMode mode, byte[] keyLabel, AppConfiguration configuration)
    {
        var payload = string.Join('.',
            (int)mode,
            Encode(RandomNumberGenerator.GetBytes(16)),
            DateTimeOffset.UtcNow.ToUnixTimeSeconds());

        return $"{payload}.{Encode(Sign(payload, keyLabel, configuration))}";
    }

    /// <summary>The mode, or null if not minted here, tampered with or expired — deliberately one answer.</summary>
    public static ExternalAuthMode? Validate(string? state, byte[] keyLabel, AppConfiguration configuration)
    {
        if (string.IsNullOrWhiteSpace(state))
        {
            return null;
        }

        var lastSeparator = state.LastIndexOf('.');
        if (lastSeparator <= 0)
        {
            return null;
        }

        var payload = state[..lastSeparator];
        var presented = Decode(state[(lastSeparator + 1)..]);

        // Fixed-time comparison: == leaks how many leading bytes matched.
        if (presented is null || !CryptographicOperations.FixedTimeEquals(presented, Sign(payload, keyLabel, configuration)))
        {
            return null;
        }

        var parts = payload.Split('.');
        if (parts.Length != 3
            || !int.TryParse(parts[0], out var mode)
            || !Enum.IsDefined(typeof(ExternalAuthMode), mode)
            || !long.TryParse(parts[2], out var issuedAtUnix))
        {
            return null;
        }

        var issuedAt = DateTimeOffset.FromUnixTimeSeconds(issuedAtUnix);
        var now = DateTimeOffset.UtcNow;

        // Reject future timestamps too.
        if (issuedAt > now.AddMinutes(1) || issuedAt.Add(Lifetime) < now)
        {
            return null;
        }

        return (ExternalAuthMode)mode;
    }

    private static byte[] Sign(string payload, byte[] keyLabel, AppConfiguration configuration)
    {
        var key = HMACSHA256.HashData(Encoding.UTF8.GetBytes(configuration.Jwt.SecretKey), keyLabel);
        return HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(payload));
    }

    private static string Encode(byte[] value) => Base64Url.EncodeToString(value);

    private static byte[]? Decode(string value)
    {
        try
        {
            return Base64Url.DecodeFromChars(value);
        }
        catch (FormatException)
        {
            return null;
        }
    }
}
