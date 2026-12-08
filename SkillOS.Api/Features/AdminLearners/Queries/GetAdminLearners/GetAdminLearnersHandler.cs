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
            .Where(l => !l.IsDeleted && l.User != null && l.User.Email != null);

        var invitationsQuery = _studentInvitationRepository.Get()
            .AsNoTracking()
            .Where(si => !si.IsDeleted);

        if (request.UniversityId.HasValue)
        {
            learnersQuery = learnersQuery.Where(l => l.UniversityId == request.UniversityId.Value);
            invitationsQuery = invitationsQuery.Where(si => si.UniversityId == request.UniversityId.Value);
        }

        if (request.CohortId.HasValue)
        {
            learnersQuery = learnersQuery.Where(l => l.CohortId == request.CohortId.Value);
            invitationsQuery = invitationsQuery.Where(si => si.CohortId == request.CohortId.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var pattern = $"%{request.Search.Trim()}%";
            learnersQuery = learnersQuery.Where(l =>
                EF.Functions.ILike(l.FullName, pattern) ||
                EF.Functions.ILike(l.User!.Email!, pattern) ||
                (l.University != null && EF.Functions.ILike(l.University.Name, pattern)) ||
                (l.Cohort != null && EF.Functions.ILike(l.Cohort.Name, pattern)));

            invitationsQuery = invitationsQuery.Where(si =>
                (si.FullName != null && EF.Functions.ILike(si.FullName, pattern)) ||
                EF.Functions.ILike(si.Email, pattern) ||
                (si.RollNumber != null && EF.Functions.ILike(si.RollNumber, pattern)) ||
                (si.University != null && EF.Functions.ILike(si.University.Name, pattern)) ||
                (si.Cohort != null && EF.Functions.ILike(si.Cohort.Name, pattern)) ||
                (si.BatchName != null && EF.Functions.ILike(si.BatchName, pattern)));
        }

        var now = DateTime.UtcNow;
        var hasStatusFilter = !string.IsNullOrWhiteSpace(request.Status)
            && !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase);

        if (hasStatusFilter)
        {
            var status = request.Status!.Trim();
            if (string.Equals(status, "Invited", StringComparison.OrdinalIgnoreCase))
            {
                learnersQuery = learnersQuery.Where(_ => false);
                invitationsQuery = invitationsQuery.Where(si => si.Status == InvitationStatus.Pending && si.ExpiresAt >= now);
            }
            else if (string.Equals(status, "Expired", StringComparison.OrdinalIgnoreCase))
            {
                learnersQuery = learnersQuery.Where(_ => false);
                invitationsQuery = invitationsQuery.Where(si => si.Status == InvitationStatus.Pending && si.ExpiresAt < now);
            }
            else if (string.Equals(status, "Revoked", StringComparison.OrdinalIgnoreCase))
            {
                learnersQuery = learnersQuery.Where(_ => false);
                invitationsQuery = invitationsQuery.Where(si => si.Status == InvitationStatus.Revoked);
            }
            else if (string.Equals(status, "Enrolled", StringComparison.OrdinalIgnoreCase))
            {
                invitationsQuery = invitationsQuery.Where(si => si.Status == InvitationStatus.Accepted);
            }
        }

        var enrolledLearners = await learnersQuery
            .Select(l => new
            {
                l.Id,
                Email = l.User!.Email!,
                l.FullName,
                l.UniversityId,
                UniversityName = l.University != null ? l.University.Name : null,
                l.CohortId,
                CohortName = l.Cohort != null ? l.Cohort.Name : null,
                l.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        var invitations = await invitationsQuery
            .Select(si => new
            {
                si.Id,
                si.Email,
                si.FullName,
                si.RollNumber,
                si.UniversityId,
                UniversityName = si.University != null ? si.University.Name : null,
                si.CohortId,
                CohortName = si.Cohort != null ? si.Cohort.Name : null,
                si.BatchName,
                si.Status,
                si.ExpiresAt,
                si.CreatedAt,
                si.AcceptedAt,
            })
            .ToListAsync(cancellationToken);

        var inviteByEmail = new Dictionary<string, (string? FullName, string? RollNumber, Guid? UniversityId, string? UniversityName, Guid? CohortId, string? BatchName, DateTime CreatedAt, DateTime? AcceptedAt)>(StringComparer.OrdinalIgnoreCase);
        foreach (var inv in invitations)
        {
            if (!string.IsNullOrWhiteSpace(inv.Email) && !inviteByEmail.ContainsKey(inv.Email))
            {
                inviteByEmail[inv.Email] = (inv.FullName, inv.RollNumber, inv.UniversityId, inv.UniversityName, inv.CohortId, inv.BatchName, inv.CreatedAt, inv.AcceptedAt);
            }
        }

        var rows = new List<AdminLearnerTableRowDto>(enrolledLearners.Count + invitations.Count);
        var seenEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var l in enrolledLearners)
        {
            var email = l.Email;
            if (string.IsNullOrWhiteSpace(email)) continue;

            inviteByEmail.TryGetValue(email, out var matchingInvite);

            rows.Add(new AdminLearnerTableRowDto
            {
                Id = l.Id,
                Email = email,
                FullName = !string.IsNullOrWhiteSpace(l.FullName)
                    ? l.FullName
                    : (!string.IsNullOrWhiteSpace(matchingInvite.FullName) ? matchingInvite.FullName! : email.Split('@')[0]),
                RollNumber = matchingInvite.RollNumber,
                UniversityId = l.UniversityId ?? matchingInvite.UniversityId,
                UniversityName = l.UniversityName ?? matchingInvite.UniversityName,
                CohortId = l.CohortId ?? matchingInvite.CohortId,
                CohortName = l.CohortName ?? matchingInvite.BatchName ?? (l.UniversityId.HasValue ? "General Pool" : "Public / Independent"),
                Status = "Enrolled",
                CreatedAt = matchingInvite.CreatedAt != default ? matchingInvite.CreatedAt : l.CreatedAt,
                ActivatedAt = matchingInvite.AcceptedAt ?? l.CreatedAt
            });

            seenEmails.Add(email);
        }

        foreach (var inv in invitations)
        {
            if (seenEmails.Contains(inv.Email)) continue;

            var statusText = inv.Status switch
            {
                InvitationStatus.Pending when inv.ExpiresAt < now => "Expired",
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
                UniversityName = inv.UniversityName,
                CohortId = inv.CohortId,
                CohortName = inv.CohortName ?? inv.BatchName ?? "General Pool",
                Status = statusText,
                CreatedAt = inv.CreatedAt,
                ActivatedAt = inv.AcceptedAt
            });

            seenEmails.Add(inv.Email);
        }

        if (!request.CohortId.HasValue && !string.IsNullOrWhiteSpace(request.BatchName) && !string.Equals(request.BatchName, "all", StringComparison.OrdinalIgnoreCase))
        {
            rows = rows.Where(r => string.Equals(r.CohortName, request.BatchName, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        if (hasStatusFilter)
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
