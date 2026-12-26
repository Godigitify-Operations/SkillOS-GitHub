using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.WithdrawCohortMember;

public class WithdrawCohortMemberHandler : IRequestHandler<WithdrawCohortMemberCommand, ErrorOr<CohortMemberDto>>
{
    private readonly ICohortMemberRepository _memberRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public WithdrawCohortMemberHandler(
        ICohortMemberRepository memberRepository,
        ICohortTenantScope tenantScope,
        IStringLocalizer localizer)
    {
        _memberRepository = memberRepository;
        _tenantScope = tenantScope;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CohortMemberDto>> Handle(
        WithdrawCohortMemberCommand request,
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
            PaymentId = member.PaymentId,
        };
    }
}
