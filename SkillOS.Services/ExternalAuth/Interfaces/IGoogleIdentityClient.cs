using Refit;

namespace SkillOS.Services.ExternalAuth.Interfaces;

/// <summary>
/// The only thing in this system that talks to Google.
///
/// Two calls, and they are the two halves of the OAuth 2.0 authorization-code flow: build the URL
/// the browser is sent to, then trade the code it comes back with for an identity. Everything above
/// this interface — the handlers, the endpoints, the web app — deals in a state string and an
/// authorization code, and knows nothing about Google's endpoints, its parameter names, or its
/// token format.
///
/// The client secret never leaves the implementation of this interface and the transport underneath
/// it (<see cref="IGoogleTokenApi"/>, whose request DTO carries it for the length of one call).
/// </summary>
public interface IGoogleIdentityClient
{
    /// <summary>
    /// Whether a Google client is configured at all. False on a fresh checkout — see
    /// <c>GoogleAuthSettings.IsConfigured</c>, which wants all three values or none.
    /// </summary>
    bool IsConfigured { get; }

    /// <summary>
    /// The URL to send the browser to, carrying the caller's opaque <paramref name="state"/> back
    /// unchanged.
    ///
    /// Building it here rather than in the front end is what keeps <c>redirect_uri</c> identical on
    /// both legs of the flow: Google compares the value sent to authorize against the one sent to
    /// the token endpoint and rejects a mismatch outright.
    /// </summary>
    string BuildAuthorizationUrl(string state);

    /// <summary>
    /// Trades a single-use authorization code for the signed-in Google account, or null if anything
    /// about that failed — the reason is logged where it is known, because none of them is
    /// something a caller can act on differently.
    ///
    /// The code is spent by this call: Google refuses a second exchange of the same one, which is
    /// what makes a replayed callback fail on its own rather than needing a check here.
    /// </summary>
    Task<GoogleIdentity?> ExchangeCodeAsync(string code, CancellationToken cancellationToken = default);
}

/// <summary>
/// Google's token endpoint, declared rather than hand-written: Refit generates the implementation
/// from this signature and the API registers it with <c>AddRefitClient</c>. Deliberately the
/// transport and nothing else — <see cref="IGoogleIdentityClient"/> sits on top and holds the
/// decisions.
///
/// The return type is <see cref="IApiResponse{T}"/>, not a bare <see cref="GoogleIdentity"/>,
/// because Google's rejections are the interesting half of this call: a spent or expired code comes
/// back as 400 <c>{"error":"invalid_grant"}</c>, and <c>IApiResponse</c> hands that body over as a
/// value instead of an exception the caller has to catch to read.
/// </summary>
public interface IGoogleTokenApi
{
    /// <summary>Where the generated client points; the path below is relative to it.</summary>
    public const string BaseAddress = "https://oauth2.googleapis.com";

    /// <summary>
    /// Form-encoded, not JSON: RFC 6749 defines the token endpoint's request as
    /// <c>application/x-www-form-urlencoded</c> and Google enforces it, which is what
    /// <see cref="BodySerializationMethod.UrlEncoded"/> renders.
    ///
    /// Refit binds the answer to <see cref="GoogleIdentity"/>, which at this point holds only the
    /// <c>id_token</c> — the claims live inside that string and <c>GoogleIdentityClient</c> unpacks
    /// them into the same type.
    /// </summary>
    [Post("/token")]
    Task<IApiResponse<GoogleIdentity>> ExchangeCodeAsync(
        [Body(BodySerializationMethod.UrlEncoded)] GoogleTokenRequest request,
        CancellationToken cancellationToken = default);
}
