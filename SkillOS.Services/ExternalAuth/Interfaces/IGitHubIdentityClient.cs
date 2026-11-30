using Refit;

namespace SkillOS.Services.ExternalAuth.Interfaces;

public interface IGitHubIdentityClient
{
    bool IsConfigured { get; }

    string BuildAuthorizationUrl(string state);

    Task<GitHubIdentity?> ExchangeCodeAsync(string code, CancellationToken cancellationToken = default);
}

[Headers("Accept: application/json", "User-Agent: SkillOS-App")]
public interface IGitHubTokenApi
{
    public const string BaseAddress = "https://github.com";

    [Post("/login/oauth/access_token")]
    Task<IApiResponse<GitHubTokenResponse>> ExchangeCodeAsync(
        [Body(BodySerializationMethod.UrlEncoded)] GitHubTokenRequest request,
        CancellationToken cancellationToken = default);
}

[Headers("User-Agent: SkillOS-App")]
public interface IGitHubUserApi
{
    public const string BaseAddress = "https://api.github.com";

    [Get("/user")]
    Task<IApiResponse<GitHubUserProfile>> GetUserAsync(
        [Authorize("Bearer")] string token,
        CancellationToken cancellationToken = default);

    [Get("/user/emails")]
    Task<IApiResponse<List<GitHubUserEmail>>> GetEmailsAsync(
        [Authorize("Bearer")] string token,
        CancellationToken cancellationToken = default);
}
