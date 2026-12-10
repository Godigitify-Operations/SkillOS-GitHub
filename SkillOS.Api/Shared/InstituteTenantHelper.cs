using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Shared;

public sealed record InstituteTenantContext(Guid? UniversityId, bool IsSuperAdmin);

public static class InstituteTenantHelper
{
    public static async Task<ErrorOr<Guid>> ResolveUniversityIdAsync(
        UserContext userContext,
        IUserRepository users,
        IStringLocalizer localizer,
        CancellationToken ct)
    {
        if (userContext.UserId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, localizer[ErrorCodes.User.Unauthorized]);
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
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        return universityId.Value;
    }

    /// <summary>
    /// Resolves the caller's tenant context. SuperAdmins (Administrator role) are allowed without
    /// a UniversityId (enabling cross-institute management); all other callers fail closed with
    /// Forbidden when they have no university association.
    /// </summary>
    public static async Task<ErrorOr<InstituteTenantContext>> ResolveTenantContextAsync(
        UserContext userContext,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IStringLocalizer localizer,
        CancellationToken ct)
    {
        if (userContext.UserId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, localizer[ErrorCodes.User.Unauthorized]);
        }

        var isSuperAdmin = await userRoles.ExistsAsync(
            ur => ur.UserId == userContext.UserId
               && ur.RoleId == SystemRoles.Administrator
               && !ur.IsDeleted
               && ur.IsActive,
            ct);

        var universityId = userContext.UniversityId
            ?? await users.Get()
                .AsNoTracking()
                .Where(u => u.Id == userContext.UserId && !u.IsDeleted && u.IsActive)
                .Select(u => u.UniversityId)
                .FirstOrDefaultAsync(ct);

        var resolvedUniversityId = universityId.HasValue && universityId.Value != Guid.Empty
            ? universityId.Value
            : (Guid?)null;

        if (!isSuperAdmin && !resolvedUniversityId.HasValue)
        {
            return Error.Forbidden(
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        return new InstituteTenantContext(resolvedUniversityId, isSuperAdmin);
    }
}
