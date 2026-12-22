using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.TransferCohortMember;

public class TransferCohortMemberHandler : IRequestHandler<TransferCohortMemberCommand, ErrorOr<CohortMemberDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public TransferCohortMemberHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        IStudentInvitationRepository studentInvitationRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CohortMemberDto>> Handle(
        TransferCohortMemberCommand request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);
        if (!batchScope.HasCohort(request.CohortId))
        {
            return Error.NotFound(ErrorCodes.Cohort.MemberNotFound, _localizer[ErrorCodes.Cohort.MemberNotFound]);
        }

        if (request.CohortId == request.TargetCohortId)
        {
            return Error.Validation(ErrorCodes.Cohort.SameCohort, _localizer[ErrorCodes.Cohort.SameCohort]);
        }

        var member = await _memberRepository.Get()
            .AsTracking()
            .Include(m => m.Cohort)
            .Include(m => m.Learner)
                .ThenInclude(l => l!.User)
            .FirstOrDefaultAsync(m => m.Id == request.MemberId && m.CohortId == request.CohortId && !m.IsDeleted, cancellationToken);

        if (member == null || member.Cohort?.UniversityId != scopedUniversityId)
        {
            return Error.NotFound(ErrorCodes.Cohort.MemberNotFound, _localizer[ErrorCodes.Cohort.MemberNotFound]);
        }

        if (member.Status != CohortMemberStatus.Active)
        {
            return Error.Validation(ErrorCodes.Cohort.MemberNotActive, _localizer[ErrorCodes.Cohort.MemberNotActive]);
        }

        var targetCohort = await _cohortRepository.Get()
            .FirstOrDefaultAsync(c => c.Id == request.TargetCohortId && !c.IsDeleted, cancellationToken);

        if (targetCohort == null || targetCohort.UniversityId != scopedUniversityId)
        {
            return Error.NotFound(ErrorCodes.Cohort.TargetNotFound, _localizer[ErrorCodes.Cohort.TargetNotFound]);
        }

        if (targetCohort.Status == CohortStatus.Cancelled || targetCohort.Status == CohortStatus.Completed)
        {
            return Error.Validation(ErrorCodes.Cohort.TargetCancelled, _localizer[ErrorCodes.Cohort.TargetCancelled]);
        }

        var alreadyActiveInTarget = await _memberRepository.Get()
            .AnyAsync(m => m.CohortId == targetCohort.Id && m.LearnerId == member.LearnerId && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);

        if (alreadyActiveInTarget)
        {
            return Error.Conflict(ErrorCodes.Cohort.AlreadyInTarget, _localizer[ErrorCodes.Cohort.AlreadyInTarget]);
        }

        if (targetCohort.MaxSeats.HasValue)
        {
            var targetActiveCount = await _memberRepository.Get()
                .CountAsync(m => m.CohortId == targetCohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
            var targetPendingInviteCount = await _studentInvitationRepository.Get()
                .CountAsync(si => si.CohortId == targetCohort.Id && !si.IsDeleted && si.Status == InvitationStatus.Pending, cancellationToken);
            if (targetActiveCount + targetPendingInviteCount >= targetCohort.MaxSeats.Value)
            {
                return Error.Validation(ErrorCodes.Cohort.TargetFull, _localizer[ErrorCodes.Cohort.TargetFull]);
            }
        }

        var now = DateTime.UtcNow;
        member.Status = CohortMemberStatus.Transferred;
        member.LeftAt = now;
        member.LeftReason = request.Reason?.Trim();
        member.TransferredToCohortId = targetCohort.Id;

        var newMember = new CohortMember
        {
            Id = Guid.CreateVersion7(),
            CohortId = targetCohort.Id,
            LearnerId = member.LearnerId,
            Status = CohortMemberStatus.Active,
            JoinedAt = now,
            PaymentId = member.PaymentId,
            IsActive = true,
        };

        if (member.Learner != null && targetCohort.CohortType == CohortType.University)
        {
            member.Learner.CohortId = targetCohort.Id;
            member.Learner.UniversityId = targetCohort.UniversityId;
        }

        await _memberRepository.AddAsync(newMember, cancellationToken);

        return new CohortMemberDto
        {
            Id = member.Id,
            CohortId = member.CohortId,
            LearnerId = member.LearnerId,
            FullName = member.Learner?.FullName ?? "Student",
            Email = member.Learner?.User?.Email ?? string.Empty,
            Status = member.Status,
            JoinedAt = member.JoinedAt,
            LeftAt = member.LeftAt,
            LeftReason = member.LeftReason,
            TransferredToCohortId = targetCohort.Id,
            TransferredToCohortName = targetCohort.Name,
            PaymentId = member.PaymentId,
        };
    }
}
