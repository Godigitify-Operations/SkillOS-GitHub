using System.Text.Json.Serialization;
using Microsoft.Extensions.Configuration;
using Refit;

namespace SkillOS.Services.ExternalAuth;

/// <summary>
/// The three values Google issues when you register an OAuth client, read from the
/// <c>Authentication:Google</c> configuration section.
///
/// All three live on the SERVER. The client id and redirect URI are not secrets, but they are still
/// resolved here rather than in the browser: Google compares the <c>redirect_uri</c> on the
/// authorize call with the one on the token exchange and rejects a mismatch, so both have to come
/// from one place, and this is it.
///
/// | Key            | Example                                              |
/// |----------------|------------------------------------------------------|
/// | `ClientId`     | `1234-abc.apps.googleusercontent.com`                |
/// | `ClientSecret` | `GOCSPX-…` — user secrets, never a file in the repo  |
/// | `RedirectUri`  | `http://localhost:3000/api/auth/google`               |
///
/// <c>RedirectUri</c> points at the WEB APP, not at this API — Google answers a browser navigation,
/// so the destination has to be something that renders. It must be registered verbatim in the
/// Google Cloud console; Google does no prefix matching, so development and production are two
/// separate entries.
///
/// Bound by <c>AppConfiguration</c> from <c>Authentication:Google</c>. In a JSON secrets file that
/// key is written with colons — the <c>__</c> spelling is an ENVIRONMENT VARIABLE escape, and a
/// JSON key containing it is one flat name that binds to nothing, which presents as EXT_001 on a
/// machine that looks correctly configured.
/// </summary>
public sealed class GoogleAuthSettings
{
    public string? ClientId { get; set; }

    public string? ClientSecret { get; set; }

    public string? RedirectUri { get; set; }

    /// <summary>
    /// All three, or none. Mirrors <c>AcsEmailSender.IsConfigured</c> and for the same reason: a
    /// partially configured client is a channel that reports itself ready and then fails every
    /// call. A fresh checkout has none of them, and "Continue with Google" has to answer
    /// <c>EXT_001</c> rather than throw.
    /// </summary>
    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ClientId)
        && !string.IsNullOrWhiteSpace(ClientSecret)
        && !string.IsNullOrWhiteSpace(RedirectUri);
}

/// <summary>
/// Everything Google says, and the only response DTO in this integration.
///
/// It is bound twice, because the token endpoint answers with a JSON object that has another one
/// packed inside it. Refit binds the outer body — which carries nothing but
/// <see cref="IdToken"/> — and the claims that identify the person are inside THAT string,
/// base64url-encoded, so it is decoded and bound to this same type. Splitting the two into separate
/// DTOs bought nothing: they are one API's answer to one call, and a caller only ever holds the
/// second instance.
///
/// Not a profile record, and nothing is stored: the caller matches on <see cref="Email"/> and, for
/// a new account, copies <see cref="FullName"/> into the register form.
/// </summary>
public sealed class GoogleIdentity
{
    /// <summary>
    /// The signed JWT the token endpoint answers with, and the only field of that response worth
    /// mapping — the body also carries an <c>access_token</c>, its <c>expires_in</c> and the granted
    /// <c>scope</c>, and a property nobody reads is an invitation to start calling Google's APIs on
    /// the user's behalf. There is no <c>refresh_token</c> to map at all, because
    /// <c>access_type</c> stays at its default.
    ///
    /// Set only on the instance Refit binds; null on the one decoded out of it, which is the
    /// instance every caller above this assembly sees.
    /// </summary>
    [JsonPropertyName("id_token")]
    public string? IdToken { get; init; }

    /// <summary>Google emits either spelling — see <c>GoogleIdentityClient.ValidIssuers</c>.</summary>
    [JsonPropertyName("iss")]
    public string? Issuer { get; init; }

    /// <summary>
    /// Who the token was minted for. The check that matters: a valid, Google-signed token issued to
    /// somebody else's client is trivially obtainable.
    /// </summary>
    [JsonPropertyName("aud")]
    public string? Audience { get; init; }

    /// <summary>
    /// Empty rather than null when the claim is absent — on the envelope instance it always is.
    /// <c>GoogleIdentityClient</c> refuses a token whose claims carry no address, so the instance a
    /// caller receives always has one.
    /// </summary>
    [JsonPropertyName("email")]
    public string Email { get; init; } = string.Empty;

    /// <summary>
    /// The <c>email_verified</c> claim, and the entire reason this flow may skip the six-digit
    /// code. False means Google does not vouch for the address — which happens on some Workspace
    /// configurations — and an unverified address is exactly what the OTP flow exists to prove.
    /// </summary>
    [JsonPropertyName("email_verified")]
    public bool EmailVerified { get; init; }

    /// <summary>May be absent; a Google account is not obliged to carry a name.</summary>
    [JsonPropertyName("name")]
    public string? FullName { get; init; }
}

/// <summary>
/// The body of the authorization-code exchange, as RFC 6749 §4.1.3 defines it. Every
/// <c>[AliasAs]</c> is the wire name Google expects; the C# names are for us.
///
/// This object carries the client secret, so it exists for the length of one call and is never
/// logged — there is no <c>ToString</c> override for the same reason.
/// </summary>
public sealed class GoogleTokenRequest
{
    /// <summary>The single-use code the browser came back with. Google refuses a second exchange of it.</summary>
    [AliasAs("code")]
    public required string Code { get; init; }

    [AliasAs("client_id")]
    public required string ClientId { get; init; }

    [AliasAs("client_secret")]
    public required string ClientSecret { get; init; }

    /// <summary>Must be byte-identical to the one sent on the authorize call — Google compares them.</summary>
    [AliasAs("redirect_uri")]
    public required string RedirectUri { get; init; }

    [AliasAs("grant_type")]
    public string GrantType { get; init; } = "authorization_code";
}

