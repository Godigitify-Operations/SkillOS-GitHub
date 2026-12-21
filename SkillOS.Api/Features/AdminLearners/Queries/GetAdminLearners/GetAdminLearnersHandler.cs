using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.AdminLearners.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearners;

public class GetAdminLearnersHandler : IRequestHandler<GetAdminLearnersQuery, ErrorOr<AdminLearnersPagedResult>>
{
    private readonly ILearnerRepository _learnerRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _privateContainer;

    public GetAdminLearnersHandler(
        ILearnerRepository learnerRepository,
        IStudentInvitationRepository studentInvitationRepository,
        IBlobStorageService blobStorage,
        AppConfiguration configuration)
    {
        _learnerRepository = learnerRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _blobStorage = blobStorage;
        _privateContainer = configuration.Storage.PrivateContainer;
    }

    public async Task<ErrorOr<AdminLearnersPagedResult>> Handle(
        GetAdminLearnersQuery request,
        CancellationToken cancellationToken)
    {
        var learnersQuery = _learnerRepository.Get()
            .AsNoTracking()
            .Where(l => !l.IsDeleted && l.User != null && l.User.Email != null);

        var invitationsQuery = _studentInvitationRepository.Get()
            .AsNoTracking()
            .Where(si => !si.IsDeleted &&
                !_learnerRepository.Get().Any(l =>
                    !l.IsDeleted &&
                    l.User != null &&
                    l.User.Email != null &&
                    l.User.Email.ToLower() == si.Email.ToLower()));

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

        if (!string.IsNullOrWhiteSpace(request.Student))
        {
            var studentPattern = $"%{request.Student.Trim()}%";
            learnersQuery = learnersQuery.Where(l =>
                EF.Functions.ILike(l.FullName, studentPattern) ||
                EF.Functions.ILike(l.User!.Email!, studentPattern));

            invitationsQuery = invitationsQuery.Where(si =>
                (si.FullName != null && EF.Functions.ILike(si.FullName, studentPattern)) ||
                EF.Functions.ILike(si.Email, studentPattern));
        }

        if (!string.IsNullOrWhiteSpace(request.RollNumber))
        {
            var rollPattern = $"%{request.RollNumber.Trim()}%";
            // Roll numbers are per institute: only the learner's own university's invitation counts.
            // Invitation emails are stored normalized (lower-case), so only the user side is folded.
            learnersQuery = learnersQuery.Where(l =>
                _studentInvitationRepository.Get().Any(si =>
                    !si.IsDeleted &&
                    si.UniversityId == l.UniversityId &&
                    si.Email == l.User!.Email!.ToLower() &&
                    si.RollNumber != null &&
                    EF.Functions.ILike(si.RollNumber, rollPattern)));

            invitationsQuery = invitationsQuery.Where(si =>
                si.RollNumber != null && EF.Functions.ILike(si.RollNumber, rollPattern));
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

        var learnerRows = learnersQuery.Select(l => new AdminLearnerTableRowDto
        {
            Id = l.Id,
            Email = l.User!.Email!,
            FullName = l.FullName,
            RollNumber = null,
            UniversityId = l.UniversityId,
            UniversityName = l.University != null ? l.University.Name : null,
            CohortId = l.CohortId,
            CohortName = l.Cohort != null
                ? l.Cohort.Name
                : (l.UniversityId != null ? "General Pool" : "Public / Independent"),
            ProfileImageUrl = l.User == null ? null : l.User.ProfileImageBlobKey,
            Status = "Enrolled",
            CreatedAt = l.CreatedAt,
            ActivatedAt = (DateTime?)l.CreatedAt
        });

        var invitationRows = invitationsQuery.Select(si => new AdminLearnerTableRowDto
        {
            Id = si.Id,
            Email = si.Email,
            FullName = si.FullName ?? si.Email,
            RollNumber = si.RollNumber,
            UniversityId = si.UniversityId,
            UniversityName = si.University != null ? si.University.Name : null,
            CohortId = si.CohortId,
            CohortName = si.Cohort != null ? si.Cohort.Name : (si.BatchName ?? "General Pool"),
            ProfileImageUrl = null,
            Status = si.Status == InvitationStatus.Pending && si.ExpiresAt < now
                ? "Expired"
                : si.Status == InvitationStatus.Pending
                    ? "Invited"
                    : si.Status == InvitationStatus.Accepted
                        ? "Enrolled"
                        : si.Status == InvitationStatus.Revoked
                            ? "Revoked"
                            : "Unknown",
            CreatedAt = si.CreatedAt,
            ActivatedAt = si.AcceptedAt
        });

        var combined = learnerRows.Concat(invitationRows);

        if (!request.CohortId.HasValue &&
            !string.IsNullOrWhiteSpace(request.BatchName) &&
            !string.Equals(request.BatchName, "all", StringComparison.OrdinalIgnoreCase))
        {
            var batchName = request.BatchName.Trim();
            combined = combined.Where(r => r.CohortName != null && EF.Functions.ILike(r.CohortName, batchName));
        }

        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var statuses = request.Status
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(s => s.ToLower())
                .ToList();

            if (statuses.Count == 1)
            {
                var statusLower = statuses[0];
                combined = combined.Where(r => r.Status.ToLower() == statusLower);
            }
            else if (statuses.Count > 1)
            {
                combined = combined.Where(r => statuses.Contains(r.Status.ToLower()));
            }
        }

        // The bounds arrive as instants computed in the browser, so the user's day boundaries are
        // already applied; truncating to .Date here would shift them by the UTC offset.
        if (request.DateFrom.HasValue)
        {
            var fromUtc = request.DateFrom.Value.UtcDateTime;
            combined = combined.Where(r => (r.ActivatedAt ?? r.CreatedAt) >= fromUtc);
        }

        if (request.DateTo.HasValue)
        {
            var toExclusiveUtc = request.DateTo.Value.UtcDateTime;
            combined = combined.Where(r => (r.ActivatedAt ?? r.CreatedAt) < toExclusiveUtc);
        }

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var totalCount = await combined.CountAsync(cancellationToken);

        var pagedRows = await combined
            .OrderByDescending(r => r.ActivatedAt ?? r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var enrolledEmails = pagedRows
            .Where(r => r.Status == "Enrolled" && r.RollNumber == null)
            .Select(r => r.Email.ToLower())
            .Distinct()
            .ToList();

        if (enrolledEmails.Count > 0)
        {
            var matchingInvites = await _studentInvitationRepository.Get()
                .AsNoTracking()
                .Where(si => !si.IsDeleted && enrolledEmails.Contains(si.Email.ToLower()))
                .Select(si => new
                {
                    si.Email,
                    si.FullName,
                    si.RollNumber,
                    si.CreatedAt,
                    si.AcceptedAt
                })
                .ToListAsync(cancellationToken);

            var inviteByEmail = matchingInvites
                .GroupBy(i => i.Email, StringComparer.OrdinalIgnoreCase)
                .ToDictionary(g => g.Key, g => g.First(), StringComparer.OrdinalIgnoreCase);

            foreach (var row in pagedRows)
            {
                if (row.Status != "Enrolled") continue;
                if (string.IsNullOrWhiteSpace(row.FullName))
                {
                    row.FullName = inviteByEmail.TryGetValue(row.Email, out var inv) && !string.IsNullOrWhiteSpace(inv.FullName)
                        ? inv.FullName!
                        : row.Email.Split('@')[0];
                }
                if (inviteByEmail.TryGetValue(row.Email, out var matched))
                {
                    row.RollNumber ??= matched.RollNumber;
                    if (matched.CreatedAt != default) row.CreatedAt = matched.CreatedAt;
                    if (matched.AcceptedAt.HasValue) row.ActivatedAt = matched.AcceptedAt;
                }
            }
        }

        foreach (var row in pagedRows)
        {
            if (row.FullName == row.Email && row.Email.Contains('@'))
            {
                row.FullName = row.Email.Split('@')[0];
            }

            if (!string.IsNullOrWhiteSpace(row.ProfileImageUrl))
            {
                row.ProfileImageUrl = Uri.TryCreate(row.ProfileImageUrl, UriKind.Absolute, out _)
                    ? row.ProfileImageUrl
                    : (_blobStorage.IsConfigured
                        ? _blobStorage.GenerateReadSasUrl(_privateContainer, row.ProfileImageUrl).Url.ToString()
                        : null);
            }
        }

        var totalEnrolled = await _learnerRepository.Get()
            .AsNoTracking()
            .CountAsync(l => !l.IsDeleted && l.User != null && l.User.Email != null, cancellationToken);

        var totalPending = await _studentInvitationRepository.Get()
            .AsNoTracking()
            .CountAsync(si =>
                !si.IsDeleted
                && si.Status == InvitationStatus.Pending
                && si.ExpiresAt >= now
                && !_learnerRepository.Get().Any(l =>
                    !l.IsDeleted
                    && l.User != null
                    && l.User.Email != null
                    && l.User.Email.ToLower() == si.Email.ToLower()),
                cancellationToken);

        return new AdminLearnersPagedResult
        {
            Items = pagedRows,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalEnrolled = totalEnrolled,
            TotalPending = totalPending
        };
    }
}
