using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Queries.GetInstituteMentors;

public class GetInstituteMentorsHandler : IRequestHandler<GetInstituteMentorsQuery, ErrorOr<GetInstituteMentorsResponseDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly ICohortTenantScope _tenantScope;

    public GetInstituteMentorsHandler(
        ICohortRepository cohortRepository,
        ICohortMentorRepository cohortMentorRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        ICohortTenantScope tenantScope)
    {
        _cohortRepository = cohortRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _tenantScope = tenantScope;
    }

    public async Task<ErrorOr<GetInstituteMentorsResponseDto>> Handle(
        GetInstituteMentorsQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveScopedUniversityIdAsync(PermissionType.View, cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;

        var cohortQuery = _cohortRepository.Get()
            .AsNoTracking()
            .Include(c => c.LeadInstructor)
                .ThenInclude(i => i!.User)
            .Where(c => !c.IsDeleted);

        if (scopedUniversityId.HasValue)
        {
            cohortQuery = cohortQuery.Where(c => c.UniversityId == scopedUniversityId.Value);
        }

        if (request.CohortId.HasValue)
        {
            cohortQuery = cohortQuery.Where(c => c.Id == request.CohortId.Value);
        }

        var cohorts = await cohortQuery.ToListAsync(cancellationToken);
        var cohortIds = cohorts.Select(c => c.Id).ToList();
        var cohortById = cohorts.ToDictionary(c => c.Id, c => c);

        if (cohortIds.Count == 0)
        {
            return new GetInstituteMentorsResponseDto
            {
                Items = new List<InstituteMentorRowDto>(),
                TotalCount = 0,
                Page = Math.Max(1, request.Page),
                PageSize = Math.Clamp(request.PageSize, 1, 100)
            };
        }

        var cohortMentors = await _cohortMentorRepository.Get()
            .AsNoTracking()
            .Include(cm => cm.Instructor)
                .ThenInclude(i => i!.User)
            .Where(cm => cohortIds.Contains(cm.CohortId) && !cm.IsDeleted)
            .ToListAsync(cancellationToken);

        var invitations = await _mentorInvitationRepository.Get()
            .AsNoTracking()
            .Where(mi => cohortIds.Contains(mi.CohortId) && !mi.IsDeleted && mi.Status != InvitationStatus.Accepted)
            .ToListAsync(cancellationToken);

        var rows = new List<InstituteMentorRowDto>();
        var seenPerCohort = new HashSet<(Guid CohortId, Guid InstructorId)>();

        foreach (var cohort in cohorts)
        {
            if (cohort.LeadInstructor != null)
            {
                seenPerCohort.Add((cohort.Id, cohort.LeadInstructor.Id));
                rows.Add(new InstituteMentorRowDto
                {
                    Id = $"lead-{cohort.Id}-{cohort.LeadInstructor.Id}",
                    InstructorId = cohort.LeadInstructor.Id,
                    CohortId = cohort.Id,
                    CohortName = cohort.Name,
                    FullName = cohort.LeadInstructor.Name,
                    Email = cohort.LeadInstructor.User?.Email ?? string.Empty,
                    Title = string.IsNullOrWhiteSpace(cohort.LeadInstructor.Title) ? "Lead Mentor" : cohort.LeadInstructor.Title,
                    IsLead = true,
                    Status = "Assigned",
                    Date = cohort.CreatedAt
                });
            }
        }

        foreach (var cm in cohortMentors)
        {
            if (cm.Instructor == null || !cohortById.TryGetValue(cm.CohortId, out var cohort))
            {
                continue;
            }
            if (!seenPerCohort.Add((cm.CohortId, cm.InstructorId)))
            {
                continue;
            }
            rows.Add(new InstituteMentorRowDto
            {
                Id = $"mentor-{cm.Id}",
                InstructorId = cm.InstructorId,
                CohortId = cm.CohortId,
                CohortName = cohort.Name,
                FullName = cm.Instructor.Name,
                Email = cm.Instructor.User?.Email ?? string.Empty,
                Title = string.IsNullOrWhiteSpace(cm.Instructor.Title) ? "Faculty Mentor" : cm.Instructor.Title,
                IsLead = cm.IsLead,
                Status = "Assigned",
                Date = cm.AssignedAt
            });
        }

        var now = DateTime.UtcNow;
        foreach (var mi in invitations)
        {
            if (!cohortById.TryGetValue(mi.CohortId, out var cohort))
            {
                continue;
            }
            var effectiveStatus = mi.Status == InvitationStatus.Pending && mi.ExpiresAt <= now
                ? "Expired"
                : mi.Status.ToString();

            rows.Add(new InstituteMentorRowDto
            {
                Id = $"invite-{mi.Id}",
                InstructorId = null,
                CohortId = mi.CohortId,
                CohortName = cohort.Name,
                FullName = string.IsNullOrWhiteSpace(mi.FullName) ? mi.Email : mi.FullName,
                Email = mi.Email,
                Title = "Faculty Mentor",
                IsLead = false,
                Status = effectiveStatus,
                Date = mi.CreatedAt
            });
        }

        IEnumerable<InstituteMentorRowDto> filtered = rows;

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLowerInvariant();
            filtered = filtered.Where(r =>
                r.FullName.ToLowerInvariant().Contains(term) ||
                r.Email.ToLowerInvariant().Contains(term) ||
                r.CohortName.ToLowerInvariant().Contains(term) ||
                r.Title.ToLowerInvariant().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(request.Mentor))
        {
            var mentorTerm = request.Mentor.Trim().ToLowerInvariant();
            filtered = filtered.Where(r =>
                r.FullName.ToLowerInvariant().Contains(mentorTerm) ||
                r.Email.ToLowerInvariant().Contains(mentorTerm));
        }

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            var statusTerm = request.Status.Trim();
            filtered = filtered.Where(r => string.Equals(r.Status, statusTerm, StringComparison.OrdinalIgnoreCase));
        }

        if (request.DateFrom.HasValue)
        {
            var fromUtc = DateTime.SpecifyKind(request.DateFrom.Value.Date, DateTimeKind.Utc);
            filtered = filtered.Where(r => r.Date >= fromUtc);
        }

        if (request.DateTo.HasValue)
        {
            var toUtc = DateTime.SpecifyKind(request.DateTo.Value.Date.AddDays(1), DateTimeKind.Utc);
            filtered = filtered.Where(r => r.Date < toUtc);
        }

        var ordered = filtered
            .OrderByDescending(r => r.Date)
            .ThenBy(r => r.FullName, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var paged = ordered
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return new GetInstituteMentorsResponseDto
        {
            Items = paged,
            TotalCount = ordered.Count,
            Page = page,
            PageSize = pageSize
        };
    }
}
