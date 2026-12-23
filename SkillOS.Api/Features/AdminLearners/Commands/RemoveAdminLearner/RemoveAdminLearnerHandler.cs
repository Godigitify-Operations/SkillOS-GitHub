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

namespace SkillOS.Api.Features.AdminLearners.Commands.RemoveAdminLearner;

public sealed class RemoveAdminLearnerHandler(
    ILearnerRepository learners,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer,
    ICohortMemberRepository cohortMembers,
    IStudentInvitationRepository invitations)
    : IRequestHandler<RemoveAdminLearnerCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        RemoveAdminLearnerCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var batchScope = await instructorBatchScope.ResolveAsync(tenantResult.Value.UniversityId, cancellationToken);
        var now = DateTime.UtcNow;

        var learner = await learners.Get()
            .AsTracking()
            .Include(l => l.User)
            .FirstOrDefaultAsync(l => l.Id == request.Id && !l.IsDeleted, cancellationToken);

        if (learner is not null)
        {
            if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, learner.UniversityId, localizer) is { } forbidden)
            {
                return forbidden;
            }

            if (batchScope.IsBatchScoped)
            {
                var inAssignedBatch =
                    (learner.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(learner.CohortId.Value)) ||
                    await cohortMembers.Get().AnyAsync(
                        m => m.LearnerId == learner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active &&
                             batchScope.AssignedCohortIds.Contains(m.CohortId),
                        cancellationToken);
                if (!inAssignedBatch)
                {
                    return Error.NotFound(
                        ErrorCodes.AdminLearner.LearnerNotFound,
                        localizer[ErrorCodes.AdminLearner.LearnerNotFound]);
                }
            }

            await using var tx = await learners.BeginTransactionAsync(cancellationToken);

            var previousUniversityId = learner.UniversityId;

            // Detach only the institute link; never delete or deactivate the user's SkillOS account.
            learner.UniversityId = null;
            learner.CohortId = null;
            learner.UpdatedAt = now;

            var activeMemberships = await cohortMembers.Get()
                .AsTracking()
                .Where(m => m.LearnerId == learner.Id
                         && !m.IsDeleted
                         && m.Status == CohortMemberStatus.Active
                         && (!previousUniversityId.HasValue || (m.Cohort != null && m.Cohort.UniversityId == previousUniversityId.Value)))
                .ToListAsync(cancellationToken);

            foreach (var membership in activeMemberships)
            {
                membership.Status = CohortMemberStatus.Withdrawn;
                membership.IsActive = false;
                membership.LeftAt = now;
                membership.LeftReason = "Removed by administrator";
                membership.UpdatedAt = now;
            }

            var normalizedEmail = learner.User?.Email?.Trim().ToLowerInvariant();
            if (previousUniversityId.HasValue && !string.IsNullOrWhiteSpace(normalizedEmail))
            {
                var matchingInvites = await invitations.Get()
                    .AsTracking()
                    .Where(si => !si.IsDeleted
                              && si.UniversityId == previousUniversityId.Value
                              && si.Email.ToLower() == normalizedEmail)
                    .ToListAsync(cancellationToken);

                foreach (var matchingInvite in matchingInvites)
                {
                    matchingInvite.IsDeleted = true;
                    matchingInvite.Status = InvitationStatus.Revoked;
                    matchingInvite.UpdatedAt = now;
                }
            }

            await learners.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);
            return Result.Success;
        }

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is not null)
        {
            if (AdminLearnerTenantGuard.CheckUniversityAccess(tenantResult.Value, invite.UniversityId, localizer) is { } forbidden)
            {
                return forbidden;
            }

            if (batchScope.IsBatchScoped && (!invite.CohortId.HasValue || !batchScope.HasCohort(invite.CohortId.Value)))
            {
                return Error.NotFound(
                    ErrorCodes.AdminLearner.LearnerNotFound,
                    localizer[ErrorCodes.AdminLearner.LearnerNotFound]);
            }

            invite.IsDeleted = true;
            invite.Status = InvitationStatus.Revoked;
            invite.UpdatedAt = now;
            await invitations.SaveChangesAsync(cancellationToken);
            return Result.Success;
        }

        return Error.NotFound(
            ErrorCodes.AdminLearner.LearnerNotFound,
            localizer[ErrorCodes.AdminLearner.LearnerNotFound]);
    }
}
