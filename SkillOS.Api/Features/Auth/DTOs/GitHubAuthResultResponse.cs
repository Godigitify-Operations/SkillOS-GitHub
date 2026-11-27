namespace SkillOS.Api.Features.Auth.DTOs;

public class GitHubAuthResultResponse
{
    public GitHubAuthOutcome Outcome { get; set; }

    public LoginResponse? Session { get; set; }

    public GitHubRegistrationDraft? Registration { get; set; }
}

public enum GitHubAuthOutcome
{
    SignedIn = 1,
    RegistrationRequired = 2,
}

public class GitHubRegistrationDraft
{
    public string Email { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public Guid EmailVerificationToken { get; set; }

    public DateTime ExpiresAt { get; set; }
}
