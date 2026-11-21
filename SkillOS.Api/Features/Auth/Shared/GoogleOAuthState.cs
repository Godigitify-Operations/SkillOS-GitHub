using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using SkillOS.Services.Configuration;

namespace SkillOS.Api.Features.Auth.Shared;

/// <summary>
/// The <c>state</c> parameter: a short, signed, self-describing string that goes out to Google with
/// the authorize call and comes back on the callback.
///
/// ## Why it is signed rather than stored
///
/// The obvious implementation is a table of outstanding attempts. This is a keyed MAC over
/// <c>mode | nonce | issued-at</c> instead, so the pair of endpoints holds no server-side state at
/// all: nothing to expire, nothing to clean up, and nothing that breaks when a second instance of
/// the API answers the callback that a first instance started. The cost is that a state cannot be
/// revoked before it expires, which is what the fifteen-minute window is for.
///
/// ## What it does and does not protect
///
/// It carries the <see cref="GoogleAuthMode"/> tamper-evidently. Without a signature the mode would
/// be a plain string in a URL the user can edit, and "register" versus "sign in" decides whether an
/// existing account is signed into or refused — not something a caller gets to choose after the
/// fact.
///
/// It is **half** of the CSRF defence, and the half that lives here. A signed state proves the
/// string was minted by this API; it cannot prove it was minted for THIS browser, because this API
/// never sees the browser — the web app does. So the Next.js layer keeps the state in an httpOnly
/// cookie between the two legs and refuses a callback whose state does not match it. Both checks
/// are needed: the cookie alone would let a caller post any mode, and this alone would let an
/// attacker complete a flow in somebody else's browser.
///
/// ## The key
///
/// Derived from <c>JwtSettings:SecretKey</c> rather than being it. One HMAC with a fixed label is
/// enough to keep this from being the same key that signs access tokens — a MAC oracle on one
/// should not be a MAC oracle on the other — and it means there is no second secret to configure,
/// rotate or forget. Rotating the JWT key invalidates outstanding states, which lasts fifteen
/// minutes and already invalidates every issued token anyway.
/// </summary>
public static class GoogleOAuthState
{
    /// <summary>
    /// How long a minted state stays acceptable. Generous enough to cover choosing an account,
    /// typing a Google password and answering a 2FA prompt; short enough that an abandoned URL in
    /// a browser history is not still usable tomorrow.
    /// </summary>
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(15);

    private static readonly byte[] KeyLabel = "SkillOS.GoogleOAuthState.v1"u8.ToArray();

    /// <summary>
    /// Mints a state for one attempt: <c>{mode}.{nonce}.{issuedAt}.{mac}</c>, all base64url, no
    /// padding, so it survives a URL untouched.
    ///
    /// The nonce makes two states minted in the same second different strings, which is what lets
    /// the web app tell one in-flight attempt from another when it compares against its cookie.
    /// </summary>
    public static string Issue(GoogleAuthMode mode, AppConfiguration configuration)
    {
        var payload = string.Join('.',
            (int)mode,
            Encode(RandomNumberGenerator.GetBytes(16)),
            DateTimeOffset.UtcNow.ToUnixTimeSeconds());

        return $"{payload}.{Encode(Sign(payload, configuration))}";
    }

    /// <summary>
    /// Returns the mode the state was minted for, or null if it was not minted here, was tampered
    /// with, or has expired.
    ///
    /// One null for all three, deliberately: the caller's answer is the same in every case — start
    /// the flow again — and telling "expired" from "bad signature" tells somebody probing it which
    /// of their guesses was closer.
    /// </summary>
    public static GoogleAuthMode? Validate(string? state, AppConfiguration configuration)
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

        // Fixed-time, and only after the length check FixedTimeEquals does for us — a plain `==` on
        // two MACs leaks how many leading bytes matched, one request at a time.
        if (presented is null || !CryptographicOperations.FixedTimeEquals(presented, Sign(payload, configuration)))
        {
            return null;
        }

        var parts = payload.Split('.');
        if (parts.Length != 3
            || !int.TryParse(parts[0], out var mode)
            || !Enum.IsDefined(typeof(GoogleAuthMode), mode)
            || !long.TryParse(parts[2], out var issuedAtUnix))
        {
            return null;
        }

        var issuedAt = DateTimeOffset.FromUnixTimeSeconds(issuedAtUnix);
        var now = DateTimeOffset.UtcNow;

        // Both ends. A state stamped in the future is either a clock problem or a forged payload
        // that somehow verified, and neither is a thing to accept for the next fifteen minutes.
        if (issuedAt > now.AddMinutes(1) || issuedAt.Add(Lifetime) < now)
        {
            return null;
        }

        return (GoogleAuthMode)mode;
    }

    /// <summary>
    /// The MAC, over a key derived from <c>JwtSettings:SecretKey</c> — the label is what separates
    /// it from the key that signs access tokens; see the note on this class.
    ///
    /// The key cannot be missing by the time this runs — <c>AppConfiguration.Validate()</c> refuses
    /// to start the process without it.
    /// </summary>
    private static byte[] Sign(string payload, AppConfiguration configuration)
    {
        var key = HMACSHA256.HashData(Encoding.UTF8.GetBytes(configuration.Jwt.SecretKey), KeyLabel);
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
