using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminLearners.Shared;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Commands.UpdateAdminLearnerRollNumber;

public sealed class UpdateAdminLearnerRollNumberHandler(
    ILearnerRepository learners,
    IStudentInvitationRepository invitations,
    IUserRepository users,
    IUserRoleRepository userRoles,
    UserContext userContext,
    IStringLocalizer localizer)
    : IRequestHandler<UpdateAdminLearnerRollNumberCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        UpdateAdminLearnerRollNumberCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var trimmedRoll = string.IsNullOrWhiteSpace(request.RollNumber)
            ? null
            : request.RollNumber.Trim();

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is not null &&
            AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } inviteForbidden)
        {
            return inviteForbidden;
        }

        if (invite is null)
        {
            var learner = await learners.Get()
                .AsNoTracking()
                .Include(l => l.User)
                .FirstOrDefaultAsync(l => l.Id == request.Id && !l.IsDeleted, cancellationToken);

            if (learner is null)
            {
                return Error.NotFound(
                    ErrorCodes.AdminLearner.LearnerNotFound,
                    localizer[ErrorCodes.AdminLearner.LearnerNotFound]);
            }

            if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, learner.UniversityId, localizer) is { } learnerForbidden)
            {
                return learnerForbidden;
            }

            var email = learner.User?.Email?.ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(email))
            {
                invite = await invitations.Get()
                    .AsTracking()
                    .Where(si => !si.IsDeleted
                              && si.UniversityId == learner.UniversityId
                              && si.Email.ToLower() == email)
                    .OrderByDescending(si => si.AcceptedAt ?? si.CreatedAt)
                    .FirstOrDefaultAsync(cancellationToken);
            }

            if (invite is null)
            {
                return Error.Validation(
                    ErrorCodes.AdminLearner.RollNumberRequiresInvite,
                    localizer[ErrorCodes.AdminLearner.RollNumberRequiresInvite]);
            }
        }

        invite.RollNumber = trimmedRoll;
        invite.UpdatedAt = DateTime.UtcNow;
        await invitations.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }
}
