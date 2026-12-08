using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.WithdrawCohortMember;

public class WithdrawCohortMemberHandler : IRequestHandler<WithdrawCohortMemberCommand, ErrorOr<CohortMemberDto>>
{
    private readonly ICohortMemberRepository _memberRepository;

    public WithdrawCohortMemberHandler(ICohortMemberRepository memberRepository)
    {
        _memberRepository = memberRepository;
    }

    public async Task<ErrorOr<CohortMemberDto>> Handle(
        WithdrawCohortMemberCommand request,
        CancellationToken cancellationToken)
    {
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
            return Error.Validation(ErrorCodes.Cohort.MemberNotActive, "Only active members can be withdrawn.");
        }

        member.Status = CohortMemberStatus.Withdrawn;
        member.LeftAt = DateTime.UtcNow;
        member.LeftReason = request.Reason?.Trim();

        if (member.Learner != null && member.Learner.CohortId == member.CohortId)
        {
            member.Learner.CohortId = null;
        }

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
            EnrollmentSource = member.EnrollmentSource,
            PaymentId = member.PaymentId,
        };
    }
}
