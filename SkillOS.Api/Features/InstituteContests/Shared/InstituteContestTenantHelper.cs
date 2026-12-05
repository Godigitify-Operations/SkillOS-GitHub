using ErrorOr;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteContests.Shared;

public static class InstituteContestTenantHelper
{
    /// <summary>
    /// Resolves the authenticated staff member's UniversityId strictly from UserContext / User record.
    /// Fails closed with Forbidden when the user has no university association.
    /// </summary>
    public static async Task<ErrorOr<Guid>> ResolveUniversityIdAsync(
        UserContext userContext,
        IUserRepository users,
        CancellationToken ct)
    {
        if (userContext.UserId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, "Authentication is required.");
        }

        var universityId = userContext.UniversityId
            ?? await users.Get()
                .AsNoTracking()
                .Where(u => u.Id == userContext.UserId && !u.IsDeleted && u.IsActive)
                .Select(u => u.UniversityId)
                .FirstOrDefaultAsync(ct);

        if (!universityId.HasValue || universityId.Value == Guid.Empty)
        {
            return Error.Forbidden(
                ErrorCodes.User.Forbidden,
                "Your account is not associated with an institute.");
        }

        return universityId.Value;
    }
}
