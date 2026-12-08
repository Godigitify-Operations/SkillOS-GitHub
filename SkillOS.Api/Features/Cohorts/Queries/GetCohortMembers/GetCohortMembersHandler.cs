using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortMembers;

public class GetCohortMembersHandler : IRequestHandler<GetCohortMembersQuery, ErrorOr<List<CohortMemberDto>>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;

    public GetCohortMembersHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
    }

    public async Task<ErrorOr<List<CohortMemberDto>>> Handle(
        GetCohortMembersQuery request,
        CancellationToken cancellationToken)
    {
        var cohortExists = await _cohortRepository.Get()
            .AnyAsync(c => c.Id == request.CohortId && !c.IsDeleted, cancellationToken);

        if (!cohortExists)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, "Cohort not found.");
        }

        var query = _memberRepository.Get()
            .AsNoTracking()
            .Include(m => m.Learner)
                .ThenInclude(l => l!.User)
            .Include(m => m.TransferredToCohort)
            .Where(m => m.CohortId == request.CohortId && !m.IsDeleted);

        if (request.Status.HasValue)
        {
            query = query.Where(m => m.Status == request.Status.Value);
        }

        var members = await query
            .OrderByDescending(m => m.JoinedAt)
            .ToListAsync(cancellationToken);

        var dtos = members.Select(m => new CohortMemberDto
        {
            Id = m.Id,
            CohortId = m.CohortId,
            LearnerId = m.LearnerId,
            FullName = m.Learner?.FullName ?? m.Learner?.User?.UserName ?? "Student",
            Email = m.Learner?.User?.Email ?? string.Empty,
            Status = m.Status,
            JoinedAt = m.JoinedAt,
            LeftAt = m.LeftAt,
            LeftReason = m.LeftReason,
            TransferredToCohortId = m.TransferredToCohortId,
            TransferredToCohortName = m.TransferredToCohort?.Name,
            EnrollmentSource = m.EnrollmentSource,
            PaymentId = m.PaymentId,
        });

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLowerInvariant();
            dtos = dtos.Where(m =>
                m.FullName.ToLowerInvariant().Contains(s) ||
                m.Email.ToLowerInvariant().Contains(s));
        }

        return dtos.ToList();
    }
}
