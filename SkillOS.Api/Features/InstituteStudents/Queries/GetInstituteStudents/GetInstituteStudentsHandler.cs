using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteStudents;

public class GetInstituteStudentsHandler : IRequestHandler<GetInstituteStudentsQuery, ErrorOr<PagedResult<InstituteStudentTableRowDto>>>
{
    private readonly IUniversityRepository _universityRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IUserRepository _users;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public GetInstituteStudentsHandler(
        IUniversityRepository universityRepository,
        ILearnerRepository learnerRepository,
        IStudentInvitationRepository studentInvitationRepository,
        IUserRepository users,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _universityRepository = universityRepository;
        _learnerRepository = learnerRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _users = users;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<PagedResult<InstituteStudentTableRowDto>>> Handle(
        GetInstituteStudentsQuery request,
        CancellationToken cancellationToken)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            _userContext, _users, _userRoles, _localizer, cancellationToken);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }

        var tenant = tenantResult.Value;
        var effectiveUniversityId = tenant.IsSuperAdmin
            ? (request.UniversityId ?? tenant.UniversityId)
            : tenant.UniversityId;

        if (!effectiveUniversityId.HasValue || effectiveUniversityId.Value == Guid.Empty)
        {
            return Error.Validation(
                ErrorCodes.Validation.Required,
                _localizer[ErrorCodes.Validation.Required, "universityId"]);
        }

        var university = await _universityRepository.Get()
            .Where(u => !u.IsDeleted && u.Id == effectiveUniversityId.Value)
            .FirstOrDefaultAsync(cancellationToken);

        if (university == null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, "No university found for the current institute administrator.");
        }

        var batchScope = await _instructorBatchScope.ResolveAsync(university.Id, cancellationToken);

        // 1. Fetch enrolled learners for this university
        // TODO: For scale, push Search/CohortId/Status predicates into these EF queries
        //       before ToListAsync instead of filtering in-memory after the merge.
        var learnersQuery = _learnerRepository.Get()
            .Include(l => l.User)
            .Include(l => l.Cohort)
            .Where(l => l.UniversityId == university.Id && !l.IsDeleted);

        // 2. Fetch invitations for this university
        var invitationsQuery = _studentInvitationRepository.Get()
            .Include(si => si.Cohort)
            .Where(si => si.UniversityId == university.Id && !si.IsDeleted);

        if (batchScope.IsBatchScoped)
        {
            learnersQuery = learnersQuery.Where(l => batchScope.AssignedLearnerIds.Contains(l.Id));

            invitationsQuery = invitationsQuery.Where(si =>
                si.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(si.CohortId.Value));
        }

        var enrolledLearners = await learnersQuery.ToListAsync(cancellationToken);
        var invitations = await invitationsQuery.ToListAsync(cancellationToken);

        var studentRows = new List<InstituteStudentTableRowDto>();
        var seenEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Enrolled learners
        foreach (var l in enrolledLearners)
        {
            var email = l.User?.Email ?? string.Empty;
            if (string.IsNullOrWhiteSpace(email)) continue;

            var matchingInvite = invitations.FirstOrDefault(i => string.Equals(i.Email, email, StringComparison.OrdinalIgnoreCase));

            studentRows.Add(new InstituteStudentTableRowDto
            {
                Id = l.Id,
                Email = email,
                FullName = !string.IsNullOrWhiteSpace(l.FullName) ? l.FullName : (!string.IsNullOrWhiteSpace(matchingInvite?.FullName) ? matchingInvite!.FullName : email.Split('@')[0]),
                RollNumber = matchingInvite?.RollNumber,
                CohortId = l.CohortId ?? matchingInvite?.CohortId,
                CohortName = l.Cohort?.Name ?? matchingInvite?.BatchName ?? "General Pool",
                Status = "Enrolled",
                CreatedAt = matchingInvite?.CreatedAt ?? l.CreatedAt,
                ActivatedAt = matchingInvite?.AcceptedAt ?? l.CreatedAt
            });

            seenEmails.Add(email);
        }

        // Pending / other invitations
        foreach (var inv in invitations)
        {
            if (seenEmails.Contains(inv.Email)) continue;

            string statusText = inv.Status switch
            {
                InvitationStatus.Pending when inv.ExpiresAt < DateTime.UtcNow => "Expired",
                InvitationStatus.Pending => "Invited",
                InvitationStatus.Accepted => "Enrolled",
                InvitationStatus.Revoked => "Revoked",
                _ => inv.Status.ToString()
            };

            studentRows.Add(new InstituteStudentTableRowDto
            {
                Id = inv.Id,
                Email = inv.Email,
                FullName = !string.IsNullOrWhiteSpace(inv.FullName) ? inv.FullName : inv.Email.Split('@')[0],
                RollNumber = inv.RollNumber,
                CohortId = inv.CohortId,
                CohortName = inv.Cohort?.Name ?? inv.BatchName ?? "General Pool",
                Status = statusText,
                CreatedAt = inv.CreatedAt,
                ActivatedAt = inv.AcceptedAt
            });

            seenEmails.Add(inv.Email);
        }

        // Filter by Search
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLowerInvariant();
            studentRows = studentRows.Where(r =>
                r.FullName.ToLowerInvariant().Contains(s) ||
                r.Email.ToLowerInvariant().Contains(s) ||
                (r.RollNumber != null && r.RollNumber.ToLowerInvariant().Contains(s)) ||
                (r.CohortName != null && r.CohortName.ToLowerInvariant().Contains(s))
            ).ToList();
        }

        // Filter by Student (name or email)
        if (!string.IsNullOrWhiteSpace(request.Student))
        {
            var s = request.Student.Trim().ToLowerInvariant();
            studentRows = studentRows.Where(r =>
                r.FullName.ToLowerInvariant().Contains(s) ||
                r.Email.ToLowerInvariant().Contains(s)
            ).ToList();
        }

        // Filter by RollNumber
        if (!string.IsNullOrWhiteSpace(request.RollNumber))
        {
            var rn = request.RollNumber.Trim().ToLowerInvariant();
            studentRows = studentRows.Where(r =>
                r.RollNumber != null && r.RollNumber.ToLowerInvariant().Contains(rn)
            ).ToList();
        }

        // Filter by Cohort / Batch
        if (request.CohortId.HasValue)
        {
            studentRows = studentRows.Where(r => r.CohortId == request.CohortId.Value).ToList();
        }
        else if (!string.IsNullOrWhiteSpace(request.BatchName) && !string.Equals(request.BatchName, "all", StringComparison.OrdinalIgnoreCase))
        {
            studentRows = studentRows.Where(r => string.Equals(r.CohortName, request.BatchName, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        // Filter by Status
        if (!string.IsNullOrWhiteSpace(request.Status) && !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            studentRows = studentRows.Where(r => string.Equals(r.Status, request.Status, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        // Filter by Date range (ActivatedAt or CreatedAt)
        if (request.DateFrom.HasValue)
        {
            var fromUtc = DateTime.SpecifyKind(request.DateFrom.Value.ToUniversalTime().Date, DateTimeKind.Utc);
            studentRows = studentRows.Where(r => (r.ActivatedAt ?? r.CreatedAt) >= fromUtc).ToList();
        }

        if (request.DateTo.HasValue)
        {
            var toUtc = DateTime.SpecifyKind(request.DateTo.Value.ToUniversalTime().Date.AddDays(1), DateTimeKind.Utc);
            studentRows = studentRows.Where(r => (r.ActivatedAt ?? r.CreatedAt) < toUtc).ToList();
        }

        var totalCount = studentRows.Count;
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var pagedRows = studentRows
            .OrderByDescending(r => r.ActivatedAt ?? r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return new PagedResult<InstituteStudentTableRowDto>
        {
            Items = pagedRows,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }
}
