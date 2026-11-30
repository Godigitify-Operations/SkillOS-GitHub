using SkillOS.Services.Configuration;

namespace SkillOS.Api.Features.Auth.Shared;

/// <summary>
/// GitHub OAuth state: wraps <see cref="ExternalOAuthState"/> with GitHub's dedicated key label.
/// </summary>
public static class GitHubOAuthState
{
    private static readonly byte[] KeyLabel = "SkillOS.GitHubOAuthState.v1"u8.ToArray();

    public static string Issue(GitHubAuthMode mode, AppConfiguration configuration) =>
        ExternalOAuthState.Issue((ExternalAuthMode)mode, KeyLabel, configuration);

    public static GitHubAuthMode? Validate(string? state, AppConfiguration configuration) =>
        (GitHubAuthMode?)ExternalOAuthState.Validate(state, KeyLabel, configuration);
}
