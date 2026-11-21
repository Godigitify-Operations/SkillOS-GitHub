namespace SkillOS.Api.Features.Auth.DTOs;

public class GoogleAuthUrlResponse
{
    /// <summary>The complete Google URL. Navigate to it; don't build or edit it.</summary>
    public string AuthorizationUrl { get; set; } = string.Empty;

    /// <summary>
    /// The state in the URL. The web app keeps it in an httpOnly cookie and refuses a callback that
    /// doesn't match — the half of the CSRF defence the API can't do.
    /// </summary>
    public string State { get; set; } = string.Empty;
}
