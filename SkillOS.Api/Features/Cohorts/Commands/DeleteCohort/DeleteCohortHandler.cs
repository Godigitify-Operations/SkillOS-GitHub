using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.DeleteCohort;

public class DeleteCohortHandler : IRequestHandler<DeleteCohortCommand, ErrorOr<Success>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IProgrammeCourseRepository _programmeCourseRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public DeleteCohortHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        ICohortMentorRepository cohortMentorRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        IStudentInvitationRepository studentInvitationRepository,
        IProgrammeCourseRepository programmeCourseRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _programmeCourseRepository = programmeCourseRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(
        DeleteCohortCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);
        if (!batchScope.HasCohort(request.Id))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var cohort = await _cohortRepository.Get()
            .AsTracking()
            .FirstOrDefaultAsync(c => c.Id == request.Id && !c.IsDeleted, cancellationToken);

        if (cohort == null || cohort.UniversityId != scopedUniversityId)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        var hasMembers = await _memberRepository.Get()
            .AnyAsync(m => m.CohortId == cohort.Id && !m.IsDeleted, cancellationToken);
        if (hasMembers)
        {
            return Error.Conflict(
                ErrorCodes.Cohort.CannotDeleteWithMembers,
                _localizer[ErrorCodes.Cohort.CannotDeleteWithMembers]);
        }

        var hasPendingStudentInvites = await _studentInvitationRepository.Get()
            .AnyAsync(si => si.CohortId == cohort.Id && !si.IsDeleted && si.Status == InvitationStatus.Pending, cancellationToken);
        var hasMentors = await _cohortMentorRepository.Get()
            .AnyAsync(cm => cm.CohortId == cohort.Id && !cm.IsDeleted, cancellationToken);
        var hasPendingMentorInvites = await _mentorInvitationRepository.Get()
            .AnyAsync(mi => mi.CohortId == cohort.Id && !mi.IsDeleted && mi.Status == InvitationStatus.Pending, cancellationToken);
        var hasLinkedCourses = cohort.CourseId.HasValue || await _programmeCourseRepository.Get()
            .AnyAsync(pc => pc.CohortId == cohort.Id && !pc.IsDeleted, cancellationToken);

        if (hasPendingStudentInvites || hasMentors || hasPendingMentorInvites || hasLinkedCourses)
        {
            var attachedParts = new List<string>();
            if (hasPendingStudentInvites) attachedParts.Add("pending student invitations");
            if (hasMentors || hasPendingMentorInvites) attachedParts.Add("assigned or invited mentors");
            if (hasLinkedCourses) attachedParts.Add("associated courses");
            return Error.Conflict(
                ErrorCodes.Cohort.CannotDeleteWithMembers,
                $"Cannot delete batch '{cohort.Name}' because it still has {string.Join(", ", attachedParts)}. Remove or reassign them before deleting.");
        }

        if (cohort.Status == CohortStatus.InProgress || cohort.Status == CohortStatus.Completed)
        {
            return Error.Validation(
                ErrorCodes.Cohort.CannotDeleteActiveOrCompleted,
                _localizer[ErrorCodes.Cohort.CannotDeleteActiveOrCompleted]);
        }

        await using var tx = await _cohortRepository.BeginTransactionAsync(cancellationToken);
        try
        {
            var cohortMentors = await _cohortMentorRepository.Get()
                .AsTracking()
                .Where(cm => cm.CohortId == cohort.Id && !cm.IsDeleted)
                .ToListAsync(cancellationToken);
            foreach (var cm in cohortMentors)
            {
                await _cohortMentorRepository.SoftDeleteAsync(cm, cancellationToken);
            }

            var mentorInvites = await _mentorInvitationRepository.Get()
                .AsTracking()
                .Where(mi => mi.CohortId == cohort.Id && !mi.IsDeleted)
                .ToListAsync(cancellationToken);
            foreach (var mi in mentorInvites)
            {
                if (mi.Status == InvitationStatus.Pending)
                {
                    mi.Status = InvitationStatus.Revoked;
                }
                await _mentorInvitationRepository.SoftDeleteAsync(mi, cancellationToken);
            }

            var studentInvites = await _studentInvitationRepository.Get()
                .AsTracking()
                .Where(si => si.CohortId == cohort.Id && !si.IsDeleted)
                .ToListAsync(cancellationToken);
            foreach (var si in studentInvites)
            {
                if (si.Status == InvitationStatus.Pending)
                {
                    si.Status = InvitationStatus.Revoked;
                }
                await _studentInvitationRepository.SoftDeleteAsync(si, cancellationToken);
            }

            await _cohortRepository.SoftDeleteAsync(cohort, cancellationToken);
            await tx.CommitAsync(cancellationToken);
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }

        return Result.Success;
    }
}
