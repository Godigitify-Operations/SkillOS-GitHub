using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohorts;

public class GetCohortsHandler : IRequestHandler<GetCohortsQuery, ErrorOr<CohortListResponseDto>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly ICohortMentorRepository _cohortMentorRepository;
    private readonly IMentorInvitationRepository _mentorInvitationRepository;
    private readonly IProgrammeCourseRepository _programmeCourseRepository;
    private readonly ICohortTenantScope _tenantScope;

    public GetCohortsHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        IStudentInvitationRepository studentInvitationRepository,
        ICohortMentorRepository cohortMentorRepository,
        IMentorInvitationRepository mentorInvitationRepository,
        IProgrammeCourseRepository programmeCourseRepository,
        ICohortTenantScope tenantScope)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _cohortMentorRepository = cohortMentorRepository;
        _mentorInvitationRepository = mentorInvitationRepository;
        _programmeCourseRepository = programmeCourseRepository;
        _tenantScope = tenantScope;
    }

    public async Task<ErrorOr<CohortListResponseDto>> Handle(
        GetCohortsQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveTenantContextAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var tenant = scopeResult.Value;
        var batchScope = await _tenantScope.ResolveInstructorBatchScopeAsync(tenant.UniversityId, cancellationToken);

        var baseQuery = _cohortRepository.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && (tenant.IsSuperAdmin || c.UniversityId == tenant.UniversityId));

        if (batchScope.IsBatchScoped)
        {
            baseQuery = baseQuery.Where(c => batchScope.AssignedCohortIds.Contains(c.Id));
        }

        var statusCounts = await baseQuery
            .GroupBy(c => c.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count, cancellationToken);
        var totalBatches = statusCounts.Values.Sum();
        var activeMembersCount = await _memberRepository.Get()
            .AsNoTracking()
            .Where(m => !m.IsDeleted &&
                m.Status == CohortMemberStatus.Active &&
                m.Cohort != null &&
                !m.Cohort.IsDeleted &&
                (tenant.IsSuperAdmin || m.Cohort.UniversityId == tenant.UniversityId) &&
                (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(m.CohortId)))
            .CountAsync(cancellationToken);
        var pendingStudentInvitesCount = await _studentInvitationRepository.Get()
            .AsNoTracking()
            .Where(si => !si.IsDeleted &&
                si.Status == InvitationStatus.Pending &&
                si.Cohort != null &&
                !si.Cohort.IsDeleted &&
                (tenant.IsSuperAdmin || si.Cohort.UniversityId == tenant.UniversityId) &&
                (!batchScope.IsBatchScoped || (si.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(si.CohortId.Value))))
            .CountAsync(cancellationToken);
        var totalStudents = activeMembersCount + pendingStudentInvitesCount;
        var leadInstructorIds = await baseQuery
            .Where(c => c.LeadInstructorId.HasValue)
            .Select(c => c.LeadInstructorId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);
        var cohortMentorInstructorIds = await _cohortMentorRepository.Get()
            .AsNoTracking()
            .Where(cm => !cm.IsDeleted &&
                cm.Cohort != null &&
                !cm.Cohort.IsDeleted &&
                (tenant.IsSuperAdmin || cm.Cohort.UniversityId == tenant.UniversityId) &&
                (!batchScope.IsBatchScoped || batchScope.AssignedCohortIds.Contains(cm.CohortId)))
            .Select(cm => cm.InstructorId)
            .Distinct()
            .ToListAsync(cancellationToken);
        var assignedFaculty = leadInstructorIds.Union(cohortMentorInstructorIds).Count();
        var semesterRows = await baseQuery
            .Where(c => c.Status == CohortStatus.Open || c.Status == CohortStatus.InProgress)
            .Select(c => new { c.CurrentSemester, c.Semesters })
            .ToListAsync(cancellationToken);
        var activeSemesters = semesterRows
            .Select(r => r.CurrentSemester ?? (r.Semesters.Count > 0 ? r.Semesters[0] : (int?)null))
            .Where(s => s.HasValue)
            .Select(s => s!.Value)
            .Distinct()
            .Count();

        var summary = new CohortSummaryDto
        {
            TotalBatches = totalBatches,
            TotalStudents = totalStudents,
            AssignedFaculty = assignedFaculty,
            ActiveSemesters = activeSemesters,
            OpenCount = statusCounts.GetValueOrDefault(CohortStatus.Open),
            InProgressCount = statusCounts.GetValueOrDefault(CohortStatus.InProgress),
            DraftCount = statusCounts.GetValueOrDefault(CohortStatus.Draft),
            CompletedCount = statusCounts.GetValueOrDefault(CohortStatus.Completed),
            CancelledCount = statusCounts.GetValueOrDefault(CohortStatus.Cancelled),
        };

        var filteredQuery = baseQuery
            .Include(c => c.University)
            .Include(c => c.Programme)
            .Include(c => c.Course)
            .Include(c => c.LeadInstructor)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var pattern = $"%{request.Search.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                EF.Functions.ILike(c.Name, pattern) ||
                EF.Functions.ILike(c.Code, pattern) ||
                (c.Programme != null && (EF.Functions.ILike(c.Programme.Name, pattern) || (c.Programme.Code != null && EF.Functions.ILike(c.Programme.Code, pattern)))) ||
                (c.University != null && EF.Functions.ILike(c.University.Name, pattern)) ||
                (c.Course != null && EF.Functions.ILike(c.Course.Name, pattern)) ||
                _programmeCourseRepository.Get().Any(pc =>
                    !pc.IsDeleted &&
                    pc.CohortId == c.Id &&
                    pc.Course != null &&
                    !pc.Course.IsDeleted &&
                    (EF.Functions.ILike(pc.Course.Title, pattern) || EF.Functions.ILike(pc.CourseCode, pattern))));
        }

        if (request.CohortType.HasValue)
            filteredQuery = filteredQuery.Where(c => c.CohortType == request.CohortType.Value);

        if (request.ProgrammeId.HasValue)
            filteredQuery = filteredQuery.Where(c => c.ProgrammeId == request.ProgrammeId.Value);

        if (request.Semester.HasValue)
        {
            var sem = request.Semester.Value;
            filteredQuery = filteredQuery.Where(c => c.Semesters.Contains(sem) || c.CurrentSemester == sem);
        }

        if (request.Status.HasValue)
            filteredQuery = filteredQuery.Where(c => c.Status == request.Status.Value);

        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            var namePattern = $"%{request.Name.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                EF.Functions.ILike(c.Name, namePattern) ||
                EF.Functions.ILike(c.Code, namePattern) ||
                (c.Programme != null && (EF.Functions.ILike(c.Programme.Name, namePattern) || (c.Programme.Code != null && EF.Functions.ILike(c.Programme.Code, namePattern)))) ||
                (c.Course != null && EF.Functions.ILike(c.Course.Name, namePattern)) ||
                _programmeCourseRepository.Get().Any(pc =>
                    !pc.IsDeleted &&
                    pc.CohortId == c.Id &&
                    pc.Course != null &&
                    !pc.Course.IsDeleted &&
                    (EF.Functions.ILike(pc.Course.Title, namePattern) || EF.Functions.ILike(pc.CourseCode, namePattern))));
        }

        if (request.MinStudents.HasValue)
        {
            var min = request.MinStudents.Value;
            filteredQuery = filteredQuery.Where(c =>
                _memberRepository.Get().Count(m => !m.IsDeleted && m.Status == CohortMemberStatus.Active && m.CohortId == c.Id) >= min);
        }

        if (request.MaxStudents.HasValue)
        {
            var max = request.MaxStudents.Value;
            filteredQuery = filteredQuery.Where(c =>
                _memberRepository.Get().Count(m => !m.IsDeleted && m.Status == CohortMemberStatus.Active && m.CohortId == c.Id) <= max);
        }

        if (request.MinMentors.HasValue)
        {
            var minMentors = request.MinMentors.Value;
            filteredQuery = filteredQuery.Where(c =>
                _cohortMentorRepository.Get().Count(cm =>
                    !cm.IsDeleted && cm.CohortId == c.Id && (!c.LeadInstructorId.HasValue || cm.InstructorId != c.LeadInstructorId.Value))
                + (c.LeadInstructorId.HasValue ? 1 : 0)
                + _mentorInvitationRepository.Get().Count(mi => !mi.IsDeleted && mi.Status == InvitationStatus.Pending && mi.CohortId == c.Id) >= minMentors);
        }

        if (request.MaxMentors.HasValue)
        {
            var maxMentors = request.MaxMentors.Value;
            filteredQuery = filteredQuery.Where(c =>
                _cohortMentorRepository.Get().Count(cm =>
                    !cm.IsDeleted && cm.CohortId == c.Id && (!c.LeadInstructorId.HasValue || cm.InstructorId != c.LeadInstructorId.Value))
                + (c.LeadInstructorId.HasValue ? 1 : 0)
                + _mentorInvitationRepository.Get().Count(mi => !mi.IsDeleted && mi.Status == InvitationStatus.Pending && mi.CohortId == c.Id) <= maxMentors);
        }

        if (!string.IsNullOrWhiteSpace(request.Mentor))
        {
            var mentorPattern = $"%{request.Mentor.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                c.LeadInstructor != null && EF.Functions.ILike(c.LeadInstructor.Name, mentorPattern));
        }

        if (!string.IsNullOrWhiteSpace(request.Course))
        {
            var coursePattern = $"%{request.Course.Trim()}%";
            filteredQuery = filteredQuery.Where(c =>
                (c.Course != null && EF.Functions.ILike(c.Course.Name, coursePattern)) ||
                _programmeCourseRepository.Get().Any(pc =>
                    !pc.IsDeleted &&
                    pc.CohortId == c.Id &&
                    pc.Course != null &&
                    !pc.Course.IsDeleted &&
                    (EF.Functions.ILike(pc.Course.Title, coursePattern) || EF.Functions.ILike(pc.CourseCode, coursePattern))));
        }

        // Instants from the browser carry the user's day boundaries; don't truncate to .Date.
        if (request.CreatedFrom.HasValue)
        {
            var fromUtc = request.CreatedFrom.Value.UtcDateTime;
            filteredQuery = filteredQuery.Where(c => c.CreatedAt >= fromUtc);
        }

        if (request.CreatedTo.HasValue)
        {
            var toExclusiveUtc = request.CreatedTo.Value.UtcDateTime;
            filteredQuery = filteredQuery.Where(c => c.CreatedAt < toExclusiveUtc);
        }

        var totalCount = await filteredQuery.CountAsync(cancellationToken);
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var utcNow = DateTime.UtcNow;

        var pagedCohorts = await filteredQuery
            .OrderByDescending(c => c.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var pagedCohortIds = pagedCohorts.Select(c => c.Id).ToList();

        var activeCounts = pagedCohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _memberRepository.Get()
                .AsNoTracking()
                .Where(m => !m.IsDeleted && m.Status == CohortMemberStatus.Active && pagedCohortIds.Contains(m.CohortId))
                .GroupBy(m => m.CohortId)
                .Select(g => new { CohortId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.CohortId, x => x.Count, cancellationToken);

        var pendingStudentInviteCounts = pagedCohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _studentInvitationRepository.Get()
                .AsNoTracking()
                .Where(si => !si.IsDeleted && si.Status == InvitationStatus.Pending && si.CohortId.HasValue && pagedCohortIds.Contains(si.CohortId.Value))
                .GroupBy(si => si.CohortId!.Value)
                .Select(g => new { CohortId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.CohortId, x => x.Count, cancellationToken);

        var assignedMentorsByCohort = pagedCohortIds.Count == 0
            ? new Dictionary<Guid, HashSet<Guid>>()
            : (await _cohortMentorRepository.Get()
                .AsNoTracking()
                .Where(cm => !cm.IsDeleted && pagedCohortIds.Contains(cm.CohortId))
                .Select(cm => new { cm.CohortId, cm.InstructorId })
                .ToListAsync(cancellationToken))
                .GroupBy(x => x.CohortId)
                .ToDictionary(g => g.Key, g => g.Select(x => x.InstructorId).ToHashSet());

        var pendingMentorInviteCounts = pagedCohortIds.Count == 0
            ? new Dictionary<Guid, int>()
            : await _mentorInvitationRepository.Get()
                .AsNoTracking()
                .Where(mi => !mi.IsDeleted && mi.Status == InvitationStatus.Pending && mi.CohortId.HasValue && pagedCohortIds.Contains(mi.CohortId.Value))
                .GroupBy(mi => mi.CohortId!.Value)
                .Select(g => new { CohortId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.CohortId, x => x.Count, cancellationToken);

        var coursesByCohort = pagedCohortIds.Count == 0
            ? new Dictionary<Guid, List<CohortCourseItemDto>>()
            : (await _programmeCourseRepository.Get()
                .AsNoTracking()
                .Where(pc =>
                    !pc.IsDeleted &&
                    pc.CohortId.HasValue &&
                    pagedCohortIds.Contains(pc.CohortId.Value) &&
                    pc.Course != null &&
                    !pc.Course.IsDeleted)
                .OrderBy(pc => pc.Semester)
                .ThenBy(pc => pc.DisplayOrder)
                .ThenBy(pc => pc.CreatedAt)
                .Select(pc => new
                {
                    CohortId = pc.CohortId!.Value,
                    Course = new CohortCourseItemDto
                    {
                        Id = pc.Course!.Id,
                        Title = pc.Course.Title,
                        Slug = pc.Course.Slug,
                        CourseCode = pc.CourseCode,
                        Semester = pc.Semester,
                    }
                })
                .ToListAsync(cancellationToken))
                .GroupBy(x => x.CohortId)
                .ToDictionary(
                    g => g.Key,
                    g => g.Select(x => x.Course).GroupBy(c => c.Id).Select(cg => cg.First()).ToList());

        var items = pagedCohorts
            .Select(c =>
            {
                var pendingInvites = pendingStudentInviteCounts.GetValueOrDefault(c.Id, 0);
                var occupiedSeats = activeCounts.GetValueOrDefault(c.Id, 0) + pendingInvites;
                var dto = CohortMapper.ToListItemDto(c, occupiedSeats, utcNow);
                dto.PendingInviteCount = pendingInvites;
                var instructorSet = assignedMentorsByCohort.TryGetValue(c.Id, out var set)
                    ? new HashSet<Guid>(set)
                    : new HashSet<Guid>();
                if (c.LeadInstructorId.HasValue)
                {
                    instructorSet.Add(c.LeadInstructorId.Value);
                }
                dto.MentorCount = instructorSet.Count + pendingMentorInviteCounts.GetValueOrDefault(c.Id, 0);

                if (coursesByCohort.TryGetValue(c.Id, out var linkedCourses) && linkedCourses.Count > 0)
                {
                    dto.Courses = linkedCourses;
                    if (string.IsNullOrWhiteSpace(dto.CourseName))
                    {
                        dto.CourseId = linkedCourses[0].Id;
                        dto.CourseName = linkedCourses[0].Title;
                    }
                }
                dto.HasAttachedData = occupiedSeats > 0 || dto.MentorCount > 0 || dto.Courses.Count > 0 || c.CourseId.HasValue;
                return dto;
            })
            .ToList();

        return new CohortListResponseDto
        {
            Summary = summary,
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
        };
    }
}
