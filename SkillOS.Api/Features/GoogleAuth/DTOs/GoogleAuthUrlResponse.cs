namespace SkillOS.Api.Features.GoogleAuth.DTOs;

/// <summary>
/// Where to send the browser, and the string that has to come back with it.
/// </summary>
public class GoogleAuthUrlResponse
{
    /// <summary>
    /// The full <c>accounts.google.com</c> URL, client id, scopes, redirect URI and state already
    /// in it. The caller navigates to this and does not build or edit any part of it — the redirect
    /// URI in particular has to match the one the token exchange will send, and only the API knows
    /// both.
    /// </summary>
    public string AuthorizationUrl { get; set; } = string.Empty;

    /// <summary>
    /// The same <c>state</c> embedded in the URL above, handed over separately so the caller can
    /// remember it without parsing a query string back out.
    ///
    /// The web app puts this in an httpOnly cookie and refuses any callback whose state does not
    /// match. That comparison is the half of the CSRF defence this API cannot do for itself — it
    /// never sees the browser. See <c>GoogleOAuthState</c>.
    /// </summary>
    public string State { get; set; } = string.Empty;
}
