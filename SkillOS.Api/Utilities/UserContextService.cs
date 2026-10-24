using System.Security.Claims;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Utilities;

/// <summary>
/// Reads UserId and InstituteId directly from the JWT claims on the current HTTP request.
/// Used as a lightweight, claim-based alternative to the DB-loaded UserContext.
/// </summary>
public class UserContextService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public UserContextService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public Guid UserId
    {
        get
        {
            var claim = _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                     ?? _httpContextAccessor.HttpContext?.User.FindFirst("sub")?.Value
                     ?? _httpContextAccessor.HttpContext?.User.FindFirst("userId")?.Value;

            return Guid.TryParse(claim, out var id) ? id : Guid.Empty;
        }
    }

    /// <summary>
    /// Populates the scoped UserContext from JWT claims.
    /// Called by the preprocessor after token validation.
    /// </summary>
    public void Populate(UserContext userContext)
    {
        var userId = UserId;
        userContext.UserId = userId;
        userContext.Id     = userId;
    }
}
