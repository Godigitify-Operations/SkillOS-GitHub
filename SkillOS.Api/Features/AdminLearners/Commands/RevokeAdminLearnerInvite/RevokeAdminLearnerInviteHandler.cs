using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminLearners.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Commands.RevokeAdminLearnerInvite;

public sealed class RevokeAdminLearnerInviteHandler(
    IStudentInvitationRepository invitations,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer)
    : IRequestHandler<RevokeAdminLearnerInviteCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        RevokeAdminLearnerInviteCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is null)
        {
            return Error.NotFound(
                ErrorCodes.AdminLearner.InviteNotFound,
                localizer[ErrorCodes.AdminLearner.InviteNotFound]);
        }

        if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } forbidden)
        {
            return forbidden;
        }

        var batchScope = await instructorBatchScope.ResolveAsync(invite.UniversityId, cancellationToken);
        if (batchScope.IsBatchScoped && (!invite.CohortId.HasValue || !batchScope.HasCohort(invite.CohortId.Value)))
        {
            return Error.NotFound(
                ErrorCodes.AdminLearner.InviteNotFound,
                localizer[ErrorCodes.AdminLearner.InviteNotFound]);
        }

        invite.Status = InvitationStatus.Revoked;
        invite.UpdatedAt = DateTime.UtcNow;
        await invitations.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }
}
