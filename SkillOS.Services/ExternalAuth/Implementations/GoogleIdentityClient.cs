using System.Buffers.Text;
using System.Text.Json;
using SkillOS.Services.Configuration;
using SkillOS.Services.ExternalAuth.Interfaces;
using Microsoft.Extensions.Logging;
using Refit;

namespace SkillOS.Services.ExternalAuth.Implementations;

/// <summary>
/// Builds Google's authorize URL and exchanges the code for an identity.
///
/// The id_token's signature is not verified, deliberately: it comes straight from Google's token
/// endpoint over TLS, in a call authenticated with our client secret. iss and aud are checked. If an
/// id_token ever arrives any other way, it must be verified against Google's JWKS.
/// </summary>
public class GoogleIdentityClient : IGoogleIdentityClient
{
    private const string AuthorizationEndpoint = "https://accounts.google.com/o/oauth2/v2/auth";

    /// <summary>Only the scopes the register form uses: id_token, email (+ verified flag), name.</summary>
    private const string Scope = "openid email profile";

    private static readonly string[] ValidIssuers = ["https://accounts.google.com", "accounts.google.com"];

    private readonly IGoogleTokenApi _tokenApi;
    private readonly ILogger<GoogleIdentityClient> _logger;
    private readonly GoogleAuthSettings _settings;

    public GoogleIdentityClient(
        AppConfiguration configuration,
        IGoogleTokenApi tokenApi,
        ILogger<GoogleIdentityClient> logger)
    {
        _tokenApi = tokenApi;
        _logger = logger;
        _settings = configuration.Google;
    }

    public bool IsConfigured => _settings.IsConfigured;

    public string BuildAuthorizationUrl(string state)
    {
        if (!IsConfigured)
        {
            throw new InvalidOperationException(
                "Authentication:Google is not configured. Callers must check IsConfigured first.");
        }

        var query = new Dictionary<string, string?>
        {
            ["client_id"] = _settings.ClientId,
            ["redirect_uri"] = _settings.RedirectUri,
            ["response_type"] = "code",
            ["scope"] = Scope,
            ["state"] = state,

            // Always ask which account; otherwise a shared machine silently signs in the wrong person.
            ["prompt"] = "select_account",
        };

        var pairs = query
            .Where(pair => !string.IsNullOrEmpty(pair.Value))
            .Select(pair => $"{Uri.EscapeDataString(pair.Key)}={Uri.EscapeDataString(pair.Value!)}");

        return $"{AuthorizationEndpoint}?{string.Join('&', pairs)}";
    }

    public async Task<GoogleIdentity?> ExchangeCodeAsync(
        string code,
        CancellationToken cancellationToken = default)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("A Google code exchange was attempted with Authentication:Google unconfigured.");
            return null;
        }

        var request = new GoogleTokenRequest
        {
            Code = code,
            ClientId = _settings.ClientId!,
            ClientSecret = _settings.ClientSecret!,
            RedirectUri = _settings.RedirectUri!,
        };

        IApiResponse<GoogleIdentity> response;
        try
        {
            response = await _tokenApi.ExchangeCodeAsync(request, cancellationToken);
        }
        catch (Exception ex) when (ex is HttpRequestException or ApiRequestException)
        {
            // Refit throws on some paths instead of reporting a response; a Google outage must not be a 500.
            cancellationToken.ThrowIfCancellationRequested();

            _logger.LogError(ex, "The Google token endpoint could not be reached.");
            return null;
        }

        using (response)
        {
            // Unreachable, refused, or unbindable. Cancellation is rethrown, not reported as a Google error.
            if (!response.IsSuccessfulWithContent)
            {
                cancellationToken.ThrowIfCancellationRequested();

                // 400 invalid_grant: expired, spent, or another client's code. The body (no secrets) tells which.
                _logger.LogWarning(
                    "The Google token exchange failed: {Status} {Detail}",
                    (int?)response.StatusCode,
                    (response.Error as ApiException)?.Content ?? response.Error?.Message);

                return null;
            }

            return ReadIdentity(response.Content.IdToken);
        }
    }

    private GoogleIdentity? ReadIdentity(string? idToken)
    {
        var claims = string.IsNullOrWhiteSpace(idToken) ? null : ReadPayload(idToken);
        if (claims is null)
        {
            // Only happens if `openid` is dropped from the scopes.
            _logger.LogWarning("The Google token response carried no readable id_token.");
            return null;
        }

        // Stops a Google-signed token minted for another client being replayed here.
        if (!ValidIssuers.Contains(claims.Issuer)
            || !string.Equals(claims.Audience, _settings.ClientId, StringComparison.Ordinal))
        {
            _logger.LogWarning(
                "An id_token issued by '{Issuer}' for client '{Audience}' is not ours to accept.",
                claims.Issuer, claims.Audience);

            return null;
        }

        if (string.IsNullOrWhiteSpace(claims.Email))
        {
            _logger.LogWarning("The Google id_token carried no email claim.");
            return null;
        }

        return claims;
    }

    /// <summary>Decodes the id_token's payload segment. No signature check — see the class summary.</summary>
    private static GoogleIdentity? ReadPayload(string jwt)
    {
        var segments = jwt.Split('.');
        if (segments.Length != 3)
        {
            return null;
        }

        try
        {
            // The BCL decoder is padding-optional.
            return JsonSerializer.Deserialize<GoogleIdentity>(Base64Url.DecodeFromChars(segments[1]));
        }
        catch (Exception ex) when (ex is FormatException or JsonException)
        {
            return null;
        }
    }
}
