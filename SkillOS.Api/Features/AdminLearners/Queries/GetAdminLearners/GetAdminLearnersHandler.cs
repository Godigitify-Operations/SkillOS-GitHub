using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.AdminLearners.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearners;

public class GetAdminLearnersHandler : IRequestHandler<GetAdminLearnersQuery, ErrorOr<PagedResult<AdminLearnerTableRowDto>>>
{
    private readonly ILearnerRepository _learnerRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;

    public GetAdminLearnersHandler(
        ILearnerRepository learnerRepository,
        IStudentInvitationRepository studentInvitationRepository)
    {
        _learnerRepository = learnerRepository;
        _studentInvitationRepository = studentInvitationRepository;
    }

    public async Task<ErrorOr<PagedResult<AdminLearnerTableRowDto>>> Handle(
        GetAdminLearnersQuery request,
        CancellationToken cancellationToken)
    {
        var learnersQuery = _learnerRepository.Get()
            .AsNoTracking()
            .Include(l => l.User)
            .Include(l => l.University)
            .Include(l => l.Cohort)
            .Where(l => !l.IsDeleted);

        var invitationsQuery = _studentInvitationRepository.Get()
            .AsNoTracking()
            .Include(si => si.University)
            .Include(si => si.Cohort)
            .Where(si => !si.IsDeleted);

        if (request.UniversityId.HasValue)
        {
            learnersQuery = learnersQuery.Where(l => l.UniversityId == request.UniversityId.Value);
            invitationsQuery = invitationsQuery.Where(si => si.UniversityId == request.UniversityId.Value);
        }

        var enrolledLearners = await learnersQuery.ToListAsync(cancellationToken);
        var invitations = await invitationsQuery.ToListAsync(cancellationToken);

        var rows = new List<AdminLearnerTableRowDto>();
        var seenEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var l in enrolledLearners)
        {
            var email = l.User?.Email ?? string.Empty;
            if (string.IsNullOrWhiteSpace(email)) continue;

            var matchingInvite = invitations.FirstOrDefault(i =>
                string.Equals(i.Email, email, StringComparison.OrdinalIgnoreCase));

            rows.Add(new AdminLearnerTableRowDto
            {
                Id = l.Id,
                Email = email,
                FullName = !string.IsNullOrWhiteSpace(l.FullName)
                    ? l.FullName
                    : (!string.IsNullOrWhiteSpace(matchingInvite?.FullName) ? matchingInvite!.FullName : email.Split('@')[0]),
                RollNumber = matchingInvite?.RollNumber,
                UniversityId = l.UniversityId ?? matchingInvite?.UniversityId,
                UniversityName = l.University?.Name ?? matchingInvite?.University?.Name,
                CohortId = l.CohortId ?? matchingInvite?.CohortId,
                CohortName = l.Cohort?.Name ?? matchingInvite?.BatchName ?? (l.UniversityId.HasValue ? "General Pool" : "Public / Independent"),
                Status = "Enrolled",
                CreatedAt = matchingInvite?.CreatedAt ?? l.CreatedAt,
                ActivatedAt = matchingInvite?.AcceptedAt ?? l.CreatedAt
            });

            seenEmails.Add(email);
        }

        foreach (var inv in invitations)
        {
            if (seenEmails.Contains(inv.Email)) continue;

            var statusText = inv.Status switch
            {
                InvitationStatus.Pending when inv.ExpiresAt < DateTime.UtcNow => "Expired",
                InvitationStatus.Pending => "Invited",
                InvitationStatus.Accepted => "Enrolled",
                InvitationStatus.Revoked => "Revoked",
                _ => inv.Status.ToString()
            };

            rows.Add(new AdminLearnerTableRowDto
            {
                Id = inv.Id,
                Email = inv.Email,
                FullName = !string.IsNullOrWhiteSpace(inv.FullName) ? inv.FullName : inv.Email.Split('@')[0],
                RollNumber = inv.RollNumber,
                UniversityId = inv.UniversityId,
                UniversityName = inv.University?.Name,
                CohortId = inv.CohortId,
                CohortName = inv.Cohort?.Name ?? inv.BatchName ?? "General Pool",
                Status = statusText,
                CreatedAt = inv.CreatedAt,
                ActivatedAt = inv.AcceptedAt
            });

            seenEmails.Add(inv.Email);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLowerInvariant();
            rows = rows.Where(r =>
                r.FullName.ToLowerInvariant().Contains(s) ||
                r.Email.ToLowerInvariant().Contains(s) ||
                (r.RollNumber != null && r.RollNumber.ToLowerInvariant().Contains(s)) ||
                (r.UniversityName != null && r.UniversityName.ToLowerInvariant().Contains(s)) ||
                (r.CohortName != null && r.CohortName.ToLowerInvariant().Contains(s))
            ).ToList();
        }

        if (request.CohortId.HasValue)
        {
            rows = rows.Where(r => r.CohortId == request.CohortId.Value).ToList();
        }
        else if (!string.IsNullOrWhiteSpace(request.BatchName) && !string.Equals(request.BatchName, "all", StringComparison.OrdinalIgnoreCase))
        {
            rows = rows.Where(r => string.Equals(r.CohortName, request.BatchName, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        if (!string.IsNullOrWhiteSpace(request.Status) && !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            rows = rows.Where(r => string.Equals(r.Status, request.Status, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        var totalCount = rows.Count;
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var pagedRows = rows
            .OrderByDescending(r => r.ActivatedAt ?? r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return new PagedResult<AdminLearnerTableRowDto>
        {
            Items = pagedRows,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }
}
