using SkillOS.Api.Features.Users.DTOs;

namespace SkillOS.Api.Features.GoogleAuth.DTOs;

/// <summary>
/// What a completed Google flow amounts to. Exactly one of the two payloads is set, and
/// <see cref="Outcome"/> says which.
///
/// A discriminated answer rather than two endpoints, because the caller cannot know in advance
/// which it will get: whether an address already has an account is precisely what it came to find
/// out. Two endpoints would mean the browser guessing, calling the wrong one, and being told to
/// call the other — with a single-use Google authorization code it has already spent.
/// </summary>
public class GoogleAuthResultResponse
{
    public GoogleAuthOutcome Outcome { get; set; }

    /// <summary>
    /// Set when <see cref="Outcome"/> is <see cref="GoogleAuthOutcome.SignedIn"/>. The same
    /// <c>LoginResponse</c> a password sign-in returns, so the caller's session handling is one
    /// code path regardless of how the person authenticated.
    /// </summary>
    public LoginResponse? Session { get; set; }

    /// <summary>
    /// Set when <see cref="Outcome"/> is <see cref="GoogleAuthOutcome.RegistrationRequired"/> — no
    /// account holds this address yet, so what comes back is everything needed to fill in the
    /// register form instead.
    /// </summary>
    public GoogleRegistrationDraft? Registration { get; set; }
}

public enum GoogleAuthOutcome
{
    /// <summary>An account exists and is now signed in. <c>Session</c> carries the tokens.</summary>
    SignedIn = 1,

    /// <summary>
    /// No account holds this address. Nothing has been created — Google proved the address, and
    /// the account is still made by <c>POST /api/auth/register</c> with the rest of the form.
    /// </summary>
    RegistrationRequired = 2,
}

/// <summary>
/// A verified address, a name to prefill, and the token that lets registration skip the six-digit
/// code.
/// </summary>
public class GoogleRegistrationDraft
{
    /// <summary>Normalized — lowercased and trimmed, exactly as the register call will compare it.</summary>
    public string Email { get; set; } = string.Empty;

    /// <summary>
    /// Google's <c>name</c> claim, or empty if the account carries none. A suggestion for the form,
    /// not a value the API will insist on: the name that reaches <c>POST /api/auth/register</c> is
    /// whatever the form sends.
    /// </summary>
    public string FullName { get; set; } = string.Empty;

    /// <summary>
    /// The same single-use proof-of-address token <c>POST /api/auth/verification/verify</c> hands
    /// out, minted here because Google has already established what the six-digit code exists to
    /// establish: that the person at the keyboard reads mail at this address.
    ///
    /// It is a real <c>verification_codes</c> row, bound to <see cref="Email"/> and spent by
    /// registration like any other — so registration itself needed no new branch, and there is one
    /// place that decides whether an address is proven.
    /// </summary>
    public Guid EmailVerificationToken { get; set; }

    /// <summary>When that token stops counting. The learner has this long to finish the form.</summary>
    public DateTime ExpiresAt { get; set; }
}
