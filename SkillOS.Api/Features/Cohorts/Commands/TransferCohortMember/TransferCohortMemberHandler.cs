using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.TransferCohortMember;

public class TransferCohortMemberHandler : IRequestHandler<TransferCohortMemberCommand, ErrorOr<CohortMemberDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;

    public TransferCohortMemberHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
    }

    public async Task<ErrorOr<CohortMemberDto>> Handle(
        TransferCohortMemberCommand request,
        CancellationToken cancellationToken)
    {
        if (request.CohortId == request.TargetCohortId)
        {
            return Error.Validation(ErrorCodes.Cohort.SameCohort, "Target cohort must be different from the current cohort.");
        }

        var member = await _memberRepository.Get()
            .Include(m => m.Learner)
                .ThenInclude(l => l!.User)
            .FirstOrDefaultAsync(m => m.Id == request.MemberId && m.CohortId == request.CohortId && !m.IsDeleted, cancellationToken);

        if (member == null)
        {
            return Error.NotFound(ErrorCodes.Cohort.MemberNotFound, "Cohort member not found.");
        }

        if (member.Status != CohortMemberStatus.Active)
        {
            return Error.Validation(ErrorCodes.Cohort.MemberNotActive, "Only active members can be transferred.");
        }

        var targetCohort = await _cohortRepository.Get()
            .FirstOrDefaultAsync(c => c.Id == request.TargetCohortId && !c.IsDeleted, cancellationToken);

        if (targetCohort == null)
        {
            return Error.NotFound(ErrorCodes.Cohort.TargetNotFound, "Target cohort not found.");
        }

        if (targetCohort.Status == CohortStatus.Cancelled)
        {
            return Error.Validation(ErrorCodes.Cohort.TargetCancelled, "Cannot transfer to a cancelled cohort.");
        }

        var alreadyActiveInTarget = await _memberRepository.Get()
            .AnyAsync(m => m.CohortId == targetCohort.Id && m.LearnerId == member.LearnerId && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);

        if (alreadyActiveInTarget)
        {
            return Error.Conflict(ErrorCodes.Cohort.AlreadyInTarget, "Student is already an active member of the target cohort.");
        }

        if (targetCohort.MaxSeats.HasValue)
        {
            var targetActiveCount = await _memberRepository.Get()
                .CountAsync(m => m.CohortId == targetCohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active, cancellationToken);
            if (targetActiveCount >= targetCohort.MaxSeats.Value)
            {
                return Error.Validation(ErrorCodes.Cohort.TargetFull, "Target cohort has reached its max seats.");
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
            EnrollmentSource = member.EnrollmentSource,
            PaymentId = member.PaymentId,
            IsActive = true,
        };

        if (member.Learner != null && targetCohort.CohortType == CohortType.University)
        {
            member.Learner.CohortId = targetCohort.Id;
            member.Learner.UniversityId = targetCohort.UniversityId;
        }

        await _memberRepository.AddAsync(newMember, cancellationToken);
        await _memberRepository.SaveChangesAsync(cancellationToken);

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
            EnrollmentSource = member.EnrollmentSource,
            PaymentId = member.PaymentId,
        };
    }
}
