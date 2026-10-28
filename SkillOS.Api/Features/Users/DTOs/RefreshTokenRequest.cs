namespace SkillOS.Api.Features.Users.DTOs;

/// <summary>
/// Request payload for token refresh.
/// The refresh token can be supplied either in the request body (for mobile apps / testing tools)
/// or automatically via HttpOnly cookie 'skillos_refresh_token' (for browser SPA clients).
/// </summary>
public class RefreshTokenRequest
{
    public string? RefreshToken { get; set; }
}
