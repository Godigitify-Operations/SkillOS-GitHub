using System.Buffers.Text;
using System.Text.Json;
using SkillOS.Services.Configuration;
using SkillOS.Services.ExternalAuth.Interfaces;
using Microsoft.Extensions.Logging;
using Refit;

namespace SkillOS.Services.ExternalAuth.Implementations;

/// <summary>
/// Google's half of the authorization-code flow: build the authorize URL, then trade the code at the
/// token endpoint and read the identity out of the <c>id_token</c> that comes back.
///
/// The exchange itself is not written here — <see cref="IGoogleTokenApi"/> declares it and Refit
/// generates the call, so this class holds the decisions and none of the plumbing. The authorize URL
/// is still assembled by hand because it is a browser destination, not a request this process makes.
///
/// ## Why the id_token's signature is not verified
///
/// It looks like an omission and is not. Google's own documentation draws the line at how the token
/// reached you: a token fetched from a browser or passed along by a client must be verified against
/// Google's JWKS, because anybody could have minted it. This one was returned by
/// <c>oauth2.googleapis.com/token</c>, over TLS, in a direct server-to-server call this process
/// made, authenticated with the client secret. There is no untrusted hop to defend against — and
/// verifying would mean fetching, caching and rotating a key set to re-derive a fact TLS already
/// established.
///
/// What IS checked is <c>iss</c> and <c>aud</c>: a token minted for a different application is not
/// ours to accept. <c>exp</c> is not, because this token was minted by the endpoint we just called,
/// milliseconds ago. The moment an id_token starts arriving from anywhere but this method, all of
/// that stops being sufficient and full signature validation becomes mandatory.
///
/// ## Nothing is stored and no Google session is kept
///
/// The access token is not even mapped: this flow asks Google who somebody is, once, and then the
/// system's own JWT takes over. <c>access_type</c> stays at its default (online) and no refresh
/// token is requested — a refresh token would be a long-lived credential for a Google account, held
/// for no purpose.
/// </summary>
public class GoogleIdentityClient : IGoogleIdentityClient
{
    /// <summary>Where the browser is sent. The v2 endpoint, which is the one Google documents today.</summary>
    private const string AuthorizationEndpoint = "https://accounts.google.com/o/oauth2/v2/auth";

    /// <summary>
    /// <c>openid</c> for the id_token itself, <c>email</c> for the address and its verified flag,
    /// <c>profile</c> for the name that prefills the register form. Nothing else — every extra
    /// scope is another line on Google's consent screen for data this system would not use.
    /// </summary>
    private const string Scope = "openid email profile";

    /// <summary>Both spellings Google has used for the issuer claim; it still emits either.</summary>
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

            // Ask which account, every time. Without it Google silently reuses whichever account
            // the browser is already signed into, which on a shared machine signs somebody into
            // the wrong SkillOS account with no visible step in between.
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
            // Refit normally reports a send failure on the response rather than throwing it, but it
            // throws on paths that never produce one, and a Google outage must not become a 500.
            cancellationToken.ThrowIfCancellationRequested();

            _logger.LogError(ex, "The Google token endpoint could not be reached.");
            return null;
        }

        using (response)
        {
            // One branch for every way this call can fail to produce a body: unreachable, refused,
            // or answered with something that would not bind. Refit wraps cancellation too, so an
            // abandoned request is rethrown rather than reported as a Google problem.
            if (!response.IsSuccessfulWithContent)
            {
                cancellationToken.ThrowIfCancellationRequested();

                // Google answers 400 with `{"error":"invalid_grant"}` for a code that is expired,
                // already spent, or issued to a different client. The body is logged because it is
                // the only thing that tells those apart; it carries no secret of ours.
                _logger.LogWarning(
                    "The Google token exchange failed: {Status} {Detail}",
                    (int?)response.StatusCode,
                    (response.Error as ApiException)?.Content ?? response.Error?.Message);

                return null;
            }

            // Refit bound the outer body, which carries only the id_token; the person is inside it.
            return ReadIdentity(response.Content.IdToken);
        }
    }

    /// <summary>
    /// Unpacks the id_token into the identity it asserts, refusing anything that is not addressed to
    /// this application.
    /// </summary>
    private GoogleIdentity? ReadIdentity(string? idToken)
    {
        var claims = string.IsNullOrWhiteSpace(idToken) ? null : ReadPayload(idToken);
        if (claims is null)
        {
            // No id_token at all only happens if `openid` was dropped from the scope list, which
            // would make this whole flow return a token and no identity.
            _logger.LogWarning("The Google token response carried no readable id_token.");
            return null;
        }

        // A valid, Google-signed id_token minted for SOMEBODY ELSE'S client is trivially
        // obtainable; this is what stops one being replayed here.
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

    /// <summary>
    /// The middle segment of a JWT, base64url-decoded and bound to <see cref="GoogleIdentity"/> —
    /// the same type Refit filled from the response body, now filled from the token inside it.
    ///
    /// The one place JSON is still bound by hand, and it has to be: the identity is not IN the
    /// response Refit mapped, it is inside the <c>id_token</c> STRING that response carries,
    /// base64url-packed into three dot-separated segments. That is not JSON on the wire, so no HTTP
    /// client can unpack it; this turns it back into JSON, and binding it is then one call.
    ///
    /// No signature check — see the note on this class for why that is sound HERE and nowhere else.
    /// </summary>
    private static GoogleIdentity? ReadPayload(string jwt)
    {
        var segments = jwt.Split('.');
        if (segments.Length != 3)
        {
            return null;
        }

        try
        {
            // The BCL's base64url decoder, which is padding-optional — the same one GoogleOAuthState
            // uses on the state parameter, and the reason there is no padding arithmetic here.
            return JsonSerializer.Deserialize<GoogleIdentity>(Base64Url.DecodeFromChars(segments[1]));
        }
        catch (Exception ex) when (ex is FormatException or JsonException)
        {
            return null;
        }
    }
}
