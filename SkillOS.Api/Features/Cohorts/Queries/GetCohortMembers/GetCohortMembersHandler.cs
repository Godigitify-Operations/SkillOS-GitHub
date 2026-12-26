using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortMembers;

public class GetCohortMembersHandler : IRequestHandler<GetCohortMembersQuery, ErrorOr<List<CohortMemberDto>>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly ICohortTenantScope _tenantScope;
    private readonly IStringLocalizer _localizer;

    public GetCohortMembersHandler(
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

    public async Task<ErrorOr<List<CohortMemberDto>>> Handle(
        GetCohortMembersQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveTenantContextAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var tenant = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(tenant.UniversityId, cancellationToken);

        var cohort = await _cohortRepository.Get()
            .AsNoTracking()
            .Where(c => c.Id == request.CohortId && !c.IsDeleted)
            .Select(c => new { c.Id, c.UniversityId })
            .FirstOrDefaultAsync(cancellationToken);

        if (cohort == null || (!tenant.IsSuperAdmin && cohort.UniversityId != tenant.UniversityId) || !batchScope.HasCohort(cohort.Id))
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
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

        var memberInviteRollNumbers = members.Count == 0
            ? new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase)
            : (await _studentInvitationRepository.Get()
                .AsNoTracking()
                .Where(si => si.CohortId == request.CohortId && !si.IsDeleted && si.RollNumber != null)
                .Select(si => new { si.Email, si.RollNumber })
                .ToListAsync(cancellationToken))
                .GroupBy(x => x.Email, StringComparer.OrdinalIgnoreCase)
                .ToDictionary(g => g.Key, g => g.First().RollNumber, StringComparer.OrdinalIgnoreCase);

        var dtos = members.Select(m =>
        {
            var email = m.Learner?.User?.Email ?? string.Empty;
            return new CohortMemberDto
            {
                Id = m.Id,
                CohortId = m.CohortId,
                LearnerId = m.LearnerId,
                FullName = m.Learner?.FullName ?? m.Learner?.User?.UserName ?? "Student",
                Email = email,
                RollNumber = !string.IsNullOrWhiteSpace(email) && memberInviteRollNumbers.TryGetValue(email, out var rn) ? rn : null,
                Status = m.Status,
                JoinedAt = m.JoinedAt,
                LeftAt = m.LeftAt,
                LeftReason = m.LeftReason,
                TransferredToCohortId = m.TransferredToCohortId,
                TransferredToCohortName = m.TransferredToCohort?.Name,
                PaymentId = m.PaymentId,
            };
        }).ToList();

        if (!request.Status.HasValue)
        {
            var memberEmails = new HashSet<string>(
                dtos.Select(d => d.Email).Where(e => !string.IsNullOrWhiteSpace(e)),
                StringComparer.OrdinalIgnoreCase);

            var pendingInvitations = await _studentInvitationRepository.Get()
                .AsNoTracking()
                .Where(si =>
                    si.CohortId == request.CohortId &&
                    !si.IsDeleted &&
                    si.Status != InvitationStatus.Accepted)
                .OrderByDescending(si => si.CreatedAt)
                .ToListAsync(cancellationToken);

            var now = DateTime.UtcNow;
            foreach (var inv in pendingInvitations)
            {
                if (string.IsNullOrWhiteSpace(inv.Email) || !memberEmails.Add(inv.Email))
                {
                    continue;
                }

                var inviteStatus = inv.Status switch
                {
                    InvitationStatus.Pending when inv.ExpiresAt < now => "Expired",
                    InvitationStatus.Pending => "Invited",
                    InvitationStatus.Revoked => "Revoked",
                    _ => inv.Status.ToString()
                };

                dtos.Add(new CohortMemberDto
                {
                    Id = inv.Id,
                    CohortId = request.CohortId,
                    LearnerId = Guid.Empty,
                    FullName = !string.IsNullOrWhiteSpace(inv.FullName)
                        ? inv.FullName
                        : inv.Email.Split('@')[0],
                    Email = inv.Email,
                    RollNumber = inv.RollNumber,
                    Status = CohortMemberStatus.Active,
                    JoinedAt = inv.CreatedAt,
                    IsPendingInvite = true,
                    InviteStatus = inviteStatus,
                });
            }

            dtos = dtos.OrderByDescending(d => d.JoinedAt).ToList();
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLowerInvariant();
            dtos = dtos.Where(m =>
                m.FullName.ToLowerInvariant().Contains(s) ||
                m.Email.ToLowerInvariant().Contains(s)).ToList();
        }

        return dtos;
    }
}
