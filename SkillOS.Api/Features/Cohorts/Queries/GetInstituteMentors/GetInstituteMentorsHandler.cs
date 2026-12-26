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
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(scopedUniversityId, cancellationToken);

        var now = DateTime.UtcNow;

        var cohortsQuery = _cohortRepository.Get()
            .Where(c => !c.IsDeleted && c.UniversityId == scopedUniversityId);

        if (batchScope.IsBatchScoped)
        {
            cohortsQuery = cohortsQuery.Where(c => batchScope.AssignedCohortIds.Contains(c.Id));
        }

        if (request.CohortId.HasValue)
        {
            cohortsQuery = cohortsQuery.Where(c => c.Id == request.CohortId.Value);
        }

        var leadRows = cohortsQuery
            .Where(c => c.LeadInstructor != null)
            .Select(c => new InstituteMentorQueryRow
            {
                RowKind = "lead",
                PrimaryId = c.Id,
                InstructorId = (Guid?)c.LeadInstructor!.Id,
                CohortId = c.Id,
                CohortName = c.Name,
                FullName = c.LeadInstructor.Name,
                Email = c.LeadInstructor.User != null ? (c.LeadInstructor.User.Email ?? string.Empty) : string.Empty,
                Title = !string.IsNullOrWhiteSpace(c.LeadInstructor.Title) ? c.LeadInstructor.Title : "Lead Mentor",
                IsLead = true,
                Status = "Assigned",
                Date = c.CreatedAt
            });

        var cohortMentorsQuery = _cohortMentorRepository.Get()
            .Where(cm => !cm.IsDeleted
                && cm.Cohort != null
                && !cm.Cohort.IsDeleted
                && cm.Cohort.UniversityId == scopedUniversityId
                && cm.Instructor != null
                && (cm.Cohort.LeadInstructorId == null || cm.Cohort.LeadInstructorId != cm.InstructorId));

        if (batchScope.IsBatchScoped)
        {
            cohortMentorsQuery = cohortMentorsQuery.Where(cm => batchScope.AssignedCohortIds.Contains(cm.CohortId));
        }

        if (request.CohortId.HasValue)
        {
            cohortMentorsQuery = cohortMentorsQuery.Where(cm => cm.CohortId == request.CohortId.Value);
        }

        var mentorRows = cohortMentorsQuery.Select(cm => new InstituteMentorQueryRow
        {
            RowKind = "mentor",
            PrimaryId = cm.Id,
            InstructorId = (Guid?)cm.InstructorId,
            CohortId = cm.CohortId,
            CohortName = cm.Cohort!.Name,
            FullName = cm.Instructor!.Name,
            Email = cm.Instructor.User != null ? (cm.Instructor.User.Email ?? string.Empty) : string.Empty,
            Title = !string.IsNullOrWhiteSpace(cm.Instructor.Title) ? cm.Instructor.Title : "Faculty Mentor",
            IsLead = cm.IsLead,
            Status = "Assigned",
            Date = cm.AssignedAt
        });

        var invitationsQuery = _mentorInvitationRepository.Get()
            .IgnoreQueryFilters()
            .Where(mi => mi.CohortId.HasValue
                && mi.Cohort != null
                && !mi.Cohort.IsDeleted
                && mi.Cohort.UniversityId == scopedUniversityId
                && ((!mi.IsDeleted && mi.Status != InvitationStatus.Accepted)
                    || (mi.IsDeleted && mi.Status == InvitationStatus.Revoked)));

        if (batchScope.IsBatchScoped)
        {
            invitationsQuery = invitationsQuery.Where(mi => batchScope.AssignedCohortIds.Contains(mi.CohortId!.Value));
        }

        if (request.CohortId.HasValue)
        {
            invitationsQuery = invitationsQuery.Where(mi => mi.CohortId == request.CohortId.Value);
        }

        var invitationRows = invitationsQuery.Select(mi => new InstituteMentorQueryRow
        {
            RowKind = "invite",
            PrimaryId = mi.Id,
            InstructorId = (Guid?)null,
            CohortId = mi.CohortId!.Value,
            CohortName = mi.Cohort!.Name,
            FullName = !string.IsNullOrWhiteSpace(mi.FullName) ? mi.FullName : mi.Email,
            Email = mi.Email,
            Title = "Faculty Mentor",
            IsLead = false,
            Status = mi.Status == InvitationStatus.Revoked
                ? "Revoked"
                : (mi.Status == InvitationStatus.Pending && mi.ExpiresAt <= now)
                    ? "Expired"
                    : mi.Status == InvitationStatus.Pending
                        ? "Pending"
                        : mi.Status == InvitationStatus.Expired
                            ? "Expired"
                            : "Pending",
            Date = mi.CreatedAt
        });

        var combined = leadRows
            .Concat(mentorRows)
            .Concat(invitationRows);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var pattern = $"%{request.Search.Trim()}%";
            combined = combined.Where(r =>
                EF.Functions.ILike(r.FullName, pattern) ||
                EF.Functions.ILike(r.Email, pattern) ||
                EF.Functions.ILike(r.CohortName, pattern) ||
                EF.Functions.ILike(r.Title, pattern));
        }

        if (!string.IsNullOrWhiteSpace(request.Mentor))
        {
            var mentorPattern = $"%{request.Mentor.Trim()}%";
            combined = combined.Where(r =>
                EF.Functions.ILike(r.FullName, mentorPattern) ||
                EF.Functions.ILike(r.Email, mentorPattern));
        }

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            var statusTerm = request.Status.Trim().ToLower();
            combined = combined.Where(r => r.Status.ToLower() == statusTerm);
        }

        if (request.DateFrom.HasValue)
        {
            var fromUtc = DateTime.SpecifyKind(request.DateFrom.Value.Date, DateTimeKind.Utc);
            combined = combined.Where(r => r.Date >= fromUtc);
        }

        if (request.DateTo.HasValue)
        {
            var toUtc = DateTime.SpecifyKind(request.DateTo.Value.Date.AddDays(1), DateTimeKind.Utc);
            combined = combined.Where(r => r.Date < toUtc);
        }

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var totalCount = await combined.CountAsync(cancellationToken);

        var pagedRows = await combined
            .OrderByDescending(r => r.Date)
            .ThenBy(r => r.FullName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var items = pagedRows.Select(r => new InstituteMentorRowDto
        {
            Id = r.RowKind switch
            {
                "lead" => $"lead-{r.CohortId}-{r.InstructorId}",
                "mentor" => $"mentor-{r.PrimaryId}",
                _ => $"invite-{r.PrimaryId}"
            },
            InstructorId = r.InstructorId,
            CohortId = r.CohortId,
            CohortName = r.CohortName,
            FullName = r.FullName,
            Email = r.Email,
            Title = r.Title,
            IsLead = r.IsLead,
            Status = r.Status,
            Date = r.Date
        }).ToList();

        return new GetInstituteMentorsResponseDto
        {
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    private sealed class InstituteMentorQueryRow
    {
        public string RowKind { get; set; } = string.Empty;
        public Guid PrimaryId { get; set; }
        public Guid? InstructorId { get; set; }
        public Guid CohortId { get; set; }
        public string CohortName { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public bool IsLead { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime Date { get; set; }
    }
}
