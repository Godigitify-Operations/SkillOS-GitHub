namespace SkillOS.Api.Features.Auth.DTOs;

/// <summary>
/// Either a session or a registration draft; <see cref="Outcome"/> says which. One endpoint, because
/// the caller can't know in advance and the Google code is single-use.
/// </summary>
public class GoogleAuthResultResponse
{
    public GoogleAuthOutcome Outcome { get; set; }

    /// <summary>Same LoginResponse as password sign-in.</summary>
    public LoginResponse? Session { get; set; }

    public GoogleRegistrationDraft? Registration { get; set; }
}

public enum GoogleAuthOutcome
{
    SignedIn = 1,

    /// <summary>Nothing is created; POST /api/auth/register still creates the account.</summary>
    RegistrationRequired = 2,
}

public class GoogleRegistrationDraft
{
    /// <summary>Lowercased and trimmed, as register compares it.</summary>
    public string Email { get; set; } = string.Empty;

    /// <summary>A suggestion for the form; may be empty.</summary>
    public string FullName { get; set; } = string.Empty;

    /// <summary>
    /// The same single-use proof-of-address token that verification/verify issues, spent by
    /// registration like any other.
    /// </summary>
    public Guid EmailVerificationToken { get; set; }

    public DateTime ExpiresAt { get; set; }
}
