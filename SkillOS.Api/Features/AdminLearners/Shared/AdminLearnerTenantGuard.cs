using ErrorOr;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Shared;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Shared;

internal static class AdminLearnerTenantGuard
{
    public static Error? CheckUniversityAccess(
        InstituteTenantContext tenant,
        Guid? targetUniversityId,
        IStringLocalizer localizer)
    {
        if (!tenant.IsSuperAdmin && targetUniversityId != tenant.UniversityId)
        {
            return Error.Forbidden(
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        return null;
    }
}
