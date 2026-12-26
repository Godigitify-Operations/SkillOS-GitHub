using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteStudents.Commands.MoveStudentBatch;

public sealed record MoveInstituteStudentBatchCommand(Guid Id, Guid TargetCohortId) : IRequest<ErrorOr<Success>>;

public sealed class MoveInstituteStudentBatchHandler(
    ICohortRepository cohorts,
    ICohortMemberRepository cohortMembers,
    ILearnerRepository learners,
    IStudentInvitationRepository invitations,
    IUserRepository users,
    IUserRoleRepository userRoles,
    IInstructorBatchScope instructorBatchScope,
    UserContext userContext,
    IStringLocalizer localizer)
    : IRequestHandler<MoveInstituteStudentBatchCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        MoveInstituteStudentBatchCommand request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }
        var tenant = tenantResult.Value;
        var batchScope = await instructorBatchScope.ResolveAsync(tenant.UniversityId, cancellationToken);

        var targetCohort = await cohorts.Get()
            .FirstOrDefaultAsync(c => c.Id == request.TargetCohortId && !c.IsDeleted, cancellationToken);

        if (targetCohort == null || !batchScope.HasCohort(targetCohort.Id))
        {
            return Error.NotFound(ErrorCodes.Cohort.TargetNotFound, localizer[ErrorCodes.Cohort.TargetNotFound]);
        }

        if (!tenant.IsSuperAdmin && targetCohort.UniversityId != tenant.UniversityId)
        {
            return Error.Forbidden(
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        if (targetCohort.Status == CohortStatus.Cancelled || targetCohort.Status == CohortStatus.Completed)
        {
            return Error.Validation(ErrorCodes.Cohort.TargetCancelled, localizer[ErrorCodes.Cohort.TargetCancelled]);
        }

        var learner = await learners.Get()
            .AsTracking()
            .Include(l => l.User)
            .FirstOrDefaultAsync(l => l.Id == request.Id && !l.IsDeleted, cancellationToken);

        if (learner != null)
        {
            if (!tenant.IsSuperAdmin && learner.UniversityId != tenant.UniversityId)
            {
                return Error.Forbidden(
                    ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                    localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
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
                    return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
                }
            }

            if (learner.CohortId == targetCohort.Id)
            {
                var alreadyMember = await cohortMembers.Get()
                    .AnyAsync(m => m.CohortId == targetCohort.Id && m.LearnerId == learner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
                if (alreadyMember)
                {
                    return Error.Conflict(ErrorCodes.Cohort.AlreadyInTarget, localizer[ErrorCodes.Cohort.AlreadyInTarget]);
                }
            }

            if (targetCohort.MaxSeats.HasValue)
            {
                var activeCount = await cohortMembers.Get()
                    .CountAsync(m => m.CohortId == targetCohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
                var pendingCount = await invitations.Get()
                    .CountAsync(si => si.CohortId == targetCohort.Id && !si.IsDeleted && si.Status == InvitationStatus.Pending, cancellationToken);
                if (activeCount + pendingCount >= targetCohort.MaxSeats.Value)
                {
                    return Error.Validation(ErrorCodes.Cohort.TargetFull, localizer[ErrorCodes.Cohort.TargetFull]);
                }
            }

            var now = DateTime.UtcNow;
            learner.CohortId = targetCohort.Id;
            await learners.SaveChangesAsync(cancellationToken);

            await cohortMembers.Get()
                .Where(m => m.LearnerId == learner.Id && m.CohortId != targetCohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(m => m.Status, CohortMemberStatus.Transferred)
                    .SetProperty(m => m.IsActive, false)
                    .SetProperty(m => m.LeftAt, now)
                    .SetProperty(m => m.TransferredToCohortId, targetCohort.Id)
                    .SetProperty(m => m.UpdatedAt, now), cancellationToken);

            var existingTargetMember = await cohortMembers.Get()
                .AnyAsync(m => m.CohortId == targetCohort.Id && m.LearnerId == learner.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
            if (!existingTargetMember)
            {
                await cohortMembers.AddAsync(new CohortMember
                {
                    Id = Guid.CreateVersion7(),
                    CohortId = targetCohort.Id,
                    LearnerId = learner.Id,
                    Status = CohortMemberStatus.Active,
                    Semester = targetCohort.CurrentSemester ?? (targetCohort.Semesters.Count > 0 ? targetCohort.Semesters[0] : null),
                    JoinedAt = now,
                    IsActive = true,
                }, cancellationToken);
                await cohortMembers.SaveChangesAsync(cancellationToken);
            }

            return Result.Success;
        }

        var invitation = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invitation == null)
        {
            return Error.NotFound("InstituteStudents.NotFound", "Student or invitation not found.");
        }

        if (!tenant.IsSuperAdmin && invitation.UniversityId != tenant.UniversityId)
        {
            return Error.Forbidden(
                ErrorCodes.Tenant.AccountNotAssociatedWithInstitute,
                localizer[ErrorCodes.Tenant.AccountNotAssociatedWithInstitute]);
        }

        if (batchScope.IsBatchScoped && (!invitation.CohortId.HasValue || !batchScope.HasCohort(invitation.CohortId.Value)))
        {
            return Error.NotFound("InstituteStudents.NotFound", "Student or invitation not found.");
        }

        if (invitation.CohortId == targetCohort.Id)
        {
            return Error.Conflict(ErrorCodes.Cohort.AlreadyInTarget, localizer[ErrorCodes.Cohort.AlreadyInTarget]);
        }

        if (targetCohort.MaxSeats.HasValue)
        {
            var activeCount = await cohortMembers.Get()
                .CountAsync(m => m.CohortId == targetCohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
            var pendingCount = await invitations.Get()
                .CountAsync(si => si.CohortId == targetCohort.Id && !si.IsDeleted && si.Status == InvitationStatus.Pending, cancellationToken);
            if (activeCount + pendingCount >= targetCohort.MaxSeats.Value)
            {
                return Error.Validation(ErrorCodes.Cohort.TargetFull, localizer[ErrorCodes.Cohort.TargetFull]);
            }
        }

        invitation.CohortId = targetCohort.Id;
        invitation.BatchName = targetCohort.Name;
        invitation.ProgrammeId = targetCohort.ProgrammeId;
        invitation.Semester = targetCohort.CurrentSemester ?? (targetCohort.Semesters.Count > 0 ? targetCohort.Semesters[0] : invitation.Semester);
        await invitations.SaveChangesAsync(cancellationToken);

        return Result.Success;
    }
}
