using System.Text.Json.Serialization;
using Refit;

namespace SkillOS.Services.ExternalAuth;

/// <summary>
/// The Authentication:GitHub OAuth client settings.
/// </summary>
public sealed class GitHubAuthSettings
{
    public string? ClientId { get; set; }

    public string? ClientSecret { get; set; }

    public string? RedirectUri { get; set; }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ClientId)
        && !string.IsNullOrWhiteSpace(ClientSecret)
        && !string.IsNullOrWhiteSpace(RedirectUri);
}

public sealed class GitHubIdentity
{
    public string Email { get; init; } = string.Empty;

    public bool EmailVerified { get; init; }

    public string? FullName { get; init; }

    public string? Username { get; init; }
}

public sealed class GitHubTokenRequest
{
    [AliasAs("client_id")]
    public required string ClientId { get; init; }

    [AliasAs("client_secret")]
    public required string ClientSecret { get; init; }

    [AliasAs("code")]
    public required string Code { get; init; }

    [AliasAs("redirect_uri")]
    public required string RedirectUri { get; init; }
}

public sealed class GitHubTokenResponse
{
    [JsonPropertyName("access_token")]
    public string? AccessToken { get; init; }

    [JsonPropertyName("token_type")]
    public string? TokenType { get; init; }

    [JsonPropertyName("scope")]
    public string? Scope { get; init; }

    [JsonPropertyName("error")]
    public string? Error { get; init; }

    [JsonPropertyName("error_description")]
    public string? ErrorDescription { get; init; }
}

public sealed class GitHubUserProfile
{
    [JsonPropertyName("id")]
    public long Id { get; init; }

    [JsonPropertyName("login")]
    public string Login { get; init; } = string.Empty;

    [JsonPropertyName("name")]
    public string? Name { get; init; }

    [JsonPropertyName("email")]
    public string? Email { get; init; }
}

public sealed class GitHubUserEmail
{
    [JsonPropertyName("email")]
    public string Email { get; init; } = string.Empty;

    [JsonPropertyName("primary")]
    public bool Primary { get; init; }

    [JsonPropertyName("verified")]
    public bool Verified { get; init; }

    [JsonPropertyName("visibility")]
    public string? Visibility { get; init; }
}
