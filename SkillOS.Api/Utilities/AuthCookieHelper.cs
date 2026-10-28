using System;
using Microsoft.AspNetCore.Http;

namespace SkillOS.Api.Utilities;

/// <summary>
/// Manages secure HttpOnly cookie storage for refresh tokens.
/// Configures SameSite=None and Secure=true for cross-origin browser client requests.
/// </summary>
public static class AuthCookieHelper
{
    public const string RefreshTokenCookieName = "skillos_refresh_token";
    public const string ApiCookiePath = "/api";

    /// <summary>
    /// Stores the raw refresh token in a secure, HttpOnly, SameSite=None cookie.
    /// </summary>
    public static void AppendRefreshTokenCookie(HttpContext httpContext, string refreshToken, DateTime expiresAt)
    {
        ArgumentNullException.ThrowIfNull(httpContext);

        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.None,
            Path = ApiCookiePath,
            Expires = new DateTimeOffset(expiresAt.ToUniversalTime())
        };

        httpContext.Response.Cookies.Append(RefreshTokenCookieName, refreshToken, cookieOptions);
    }

    /// <summary>
    /// Explicitly expires and removes the refresh token cookie upon logout or invalidation.
    /// </summary>
    public static void ClearRefreshTokenCookie(HttpContext httpContext)
    {
        ArgumentNullException.ThrowIfNull(httpContext);

        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.None,
            Path = ApiCookiePath,
            Expires = DateTimeOffset.UtcNow.AddDays(-1)
        };

        httpContext.Response.Cookies.Delete(RefreshTokenCookieName, cookieOptions);
    }
}
