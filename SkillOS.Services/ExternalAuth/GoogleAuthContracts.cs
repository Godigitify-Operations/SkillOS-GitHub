using System.Text.Json.Serialization;
using Microsoft.Extensions.Configuration;
using Refit;

namespace SkillOS.Services.ExternalAuth;

/// <summary>
/// The Authentication:Google OAuth client. All three stay server-side: Google rejects a token
/// exchange whose redirect_uri differs from the authorize call's. RedirectUri is the web app's
/// /api/auth/google route and must be registered verbatim in the Google console.
/// </summary>
public sealed class GoogleAuthSettings
{
    public string? ClientId { get; set; }

    public string? ClientSecret { get; set; }

    public string? RedirectUri { get; set; }

    /// <summary>All three or none, so a half-configured client answers EXT_001 instead of failing at Google.</summary>
    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ClientId)
        && !string.IsNullOrWhiteSpace(ClientSecret)
        && !string.IsNullOrWhiteSpace(RedirectUri);
}

/// <summary>
/// Google's token response and, decoded from its id_token, the identity claims — one type bound
/// twice. Nothing is stored.
/// </summary>
public sealed class GoogleIdentity
{
    /// <summary>
    /// Set only on the Refit-bound envelope. access_token is deliberately unmapped, and no refresh
    /// token is ever requested.
    /// </summary>
    [JsonPropertyName("id_token")]
    public string? IdToken { get; init; }

    /// <summary>Google emits either spelling; see GoogleIdentityClient.ValidIssuers.</summary>
    [JsonPropertyName("iss")]
    public string? Issuer { get; init; }

    /// <summary>Must be our client id: a Google-signed token issued to another client is easy to get.</summary>
    [JsonPropertyName("aud")]
    public string? Audience { get; init; }

    /// <summary>Empty when absent; GoogleIdentityClient refuses claims without an address.</summary>
    [JsonPropertyName("email")]
    public string Email { get; init; } = string.Empty;

    /// <summary>The only reason this flow may skip the six-digit code.</summary>
    [JsonPropertyName("email_verified")]
    public bool EmailVerified { get; init; }

    [JsonPropertyName("name")]
    public string? FullName { get; init; }
}

/// <summary>RFC 6749 §4.1.3 token request. Carries the client secret: never log it.</summary>
public sealed class GoogleTokenRequest
{
    [AliasAs("code")]
    public required string Code { get; init; }

    [AliasAs("client_id")]
    public required string ClientId { get; init; }

    [AliasAs("client_secret")]
    public required string ClientSecret { get; init; }

    /// <summary>Must match the authorize call's byte for byte.</summary>
    [AliasAs("redirect_uri")]
    public required string RedirectUri { get; init; }

    [AliasAs("grant_type")]
    public string GrantType { get; init; } = "authorization_code";
}

