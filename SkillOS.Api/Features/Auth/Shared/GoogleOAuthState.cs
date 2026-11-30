using SkillOS.Services.Configuration;

namespace SkillOS.Api.Features.Auth.Shared;

/// <summary>
/// Google OAuth state: wraps <see cref="ExternalOAuthState"/> with Google's dedicated key label.
/// </summary>
public static class GoogleOAuthState
{
    private static readonly byte[] KeyLabel = "SkillOS.GoogleOAuthState.v1"u8.ToArray();

    public static string Issue(GoogleAuthMode mode, AppConfiguration configuration) =>
        ExternalOAuthState.Issue((ExternalAuthMode)mode, KeyLabel, configuration);

    public static GoogleAuthMode? Validate(string? state, AppConfiguration configuration) =>
        (GoogleAuthMode?)ExternalOAuthState.Validate(state, KeyLabel, configuration);
}
