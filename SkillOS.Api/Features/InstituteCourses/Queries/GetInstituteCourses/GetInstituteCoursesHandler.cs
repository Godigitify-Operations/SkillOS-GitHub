using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourses;

public class GetInstituteCoursesHandler : IRequestHandler<GetInstituteCoursesQuery, ErrorOr<PagedResult<InstituteCourseTableRowDto>>>
{
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly ICourseDetailRepository _courses;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly ICourseLabRepository _labs;
    private readonly ICourseAssignmentRepository _assignments;
    private readonly ICourseResourceRepository _resources;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorBatchScope _instructorBatchScope;
    private readonly UserContext _userContext;

    public GetInstituteCoursesHandler(
        IProgrammeCourseRepository programmeCourses,
        ICourseDetailRepository courses,
        ICourseCurriculumModuleRepository modules,
        ICourseLabRepository labs,
        ICourseAssignmentRepository assignments,
        ICourseResourceRepository resources,
        IUserRoleRepository userRoles,
        IInstructorBatchScope instructorBatchScope,
        UserContext userContext)
    {
        _programmeCourses = programmeCourses;
        _courses = courses;
        _modules = modules;
        _labs = labs;
        _assignments = assignments;
        _resources = resources;
        _userRoles = userRoles;
        _instructorBatchScope = instructorBatchScope;
        _userContext = userContext;
    }

    public async Task<ErrorOr<PagedResult<InstituteCourseTableRowDto>>> Handle(
        GetInstituteCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var isSuperAdmin = await _userRoles.ExistsAsync(
            ur => ur.UserId == _userContext.UserId && ur.RoleId == SystemRoles.Administrator && !ur.IsDeleted && ur.IsActive,
            cancellationToken);

        var isSkillOsMentor = !isSuperAdmin && await _userRoles.ExistsAsync(
            ur => ur.UserId == _userContext.UserId && ur.RoleId == SystemRoles.SkillOSMentor && !ur.IsDeleted && ur.IsActive,
            cancellationToken);

        var effectiveUniversityId = isSuperAdmin
            ? request.UniversityId
            : _userContext.UniversityId;

        var hasUniversityAccess = isSuperAdmin ||
            (effectiveUniversityId.HasValue &&
             effectiveUniversityId.Value != Guid.Empty &&
             await _userRoles.ExistsAsync(
                 ur => ur.UserId == _userContext.UserId &&
                       !ur.IsDeleted &&
                       ur.IsActive &&
                       (ur.RoleId == SystemRoles.InstituteAdmin || ur.RoleId == SystemRoles.Instructor),
                 cancellationToken));

        if (!isSuperAdmin && !isSkillOsMentor && !hasUniversityAccess)
        {
            return new PagedResult<InstituteCourseTableRowDto>
            {
                TotalCount = 0,
                Page = page,
                PageSize = pageSize,
                Items = []
            };
        }

        var query = _programmeCourses.Get()
            .AsNoTracking()
            .Where(pc =>
                !pc.IsDeleted &&
                pc.IsActive &&
                pc.Course != null &&
                !pc.Course.IsDeleted &&
                pc.Programme != null &&
                !pc.Programme.IsDeleted);

        if (effectiveUniversityId.HasValue && effectiveUniversityId.Value != Guid.Empty)
        {
            query = query.Where(pc => pc.Programme!.UniversityId == effectiveUniversityId.Value);
        }

        var batchScope = await _instructorBatchScope.ResolveAsync(effectiveUniversityId, cancellationToken);
        if (batchScope.IsBatchScoped)
        {
            query = query.Where(pc =>
                (pc.CohortId.HasValue && batchScope.AssignedCohortIds.Contains(pc.CohortId.Value)) ||
                (!pc.CohortId.HasValue && batchScope.AssignedProgrammeIds.Contains(pc.ProgrammeId)));
        }

        if (request.Semester.HasValue)
        {
            query = query.Where(pc => pc.Semester == request.Semester.Value);
        }

        if (request.FieldOfStudyId.HasValue)
        {
            query = query.Where(pc => pc.ProgrammeId == request.FieldOfStudyId.Value);
        }

        if (request.ProgrammeId.HasValue)
        {
            query = query.Where(pc => pc.ProgrammeId == request.ProgrammeId.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var searchPattern = $"%{request.Search.Trim()}%";
            query = query.Where(pc =>
                EF.Functions.ILike(pc.Course!.Title, searchPattern) ||
                EF.Functions.ILike(pc.CourseCode, searchPattern) ||
                EF.Functions.ILike(pc.Programme!.Name, searchPattern) ||
                (pc.Programme!.University != null && EF.Functions.ILike(pc.Programme.University.Name, searchPattern)));
        }

        var normalizedCourseType = request.CourseType?.Trim().ToLowerInvariant();
        var includeUniversityCourses = hasUniversityAccess && normalizedCourseType != "skillos";
        var includeStandaloneSkillOs =
            (isSuperAdmin || isSkillOsMentor) &&
            normalizedCourseType != "university" &&
            !request.UniversityId.HasValue &&
            !request.FieldOfStudyId.HasValue &&
            !request.ProgrammeId.HasValue &&
            !request.Semester.HasValue;

        var universityRowsQuery = query.Select(pc => new
        {
            Id = pc.Course!.Id,
            ProgrammeCourseId = (Guid?)pc.Id,
            Title = pc.Course.Title,
            Slug = pc.Course.Slug,
            CourseCode = pc.CourseCode,
            DepartmentName = pc.Programme!.Name,
            UniversityName = pc.Programme.University != null ? pc.Programme.University.Name : (string?)null,
            IsSkillOsCourse = false,
            FieldOfStudyId = pc.ProgrammeId,
            Semester = pc.Semester,
            DisplayOrder = pc.DisplayOrder,
            Credits = pc.Credits.HasValue ? (int)pc.Credits.Value : 0,
            IsActive = pc.IsActive && (pc.Course == null || pc.Course.IsActive),
            IsPublished = pc.Course != null && pc.Course.IsPublished,
        });

        var skillOsQuery = _courses.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted));

        if (isSkillOsMentor && !isSuperAdmin)
        {
            skillOsQuery = skillOsQuery.Where(c => c.Instructor != null && c.Instructor.IsActive && c.Instructor.UserId == _userContext.UserId);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var searchPattern = $"%{request.Search.Trim()}%";
            skillOsQuery = skillOsQuery.Where(c =>
                EF.Functions.ILike(c.Title, searchPattern) ||
                (c.CourseCode != null && EF.Functions.ILike(c.CourseCode, searchPattern)) ||
                EF.Functions.ILike(c.Slug, searchPattern));
        }

        var skillOsRowsQuery = skillOsQuery.Select(c => new
        {
            Id = c.Id,
            ProgrammeCourseId = (Guid?)null,
            Title = c.Title,
            Slug = c.Slug,
            CourseCode = c.CourseCode ?? "SKILLOS",
            DepartmentName = "SkillOS",
            UniversityName = (string?)null,
            IsSkillOsCourse = true,
            FieldOfStudyId = 0,
            Semester = 0,
            DisplayOrder = 0,
            Credits = 0,
            IsActive = c.IsActive,
            IsPublished = c.IsPublished,
        });

        var combinedQuery = includeUniversityCourses && includeStandaloneSkillOs
            ? universityRowsQuery.Concat(skillOsRowsQuery)
            : includeUniversityCourses
                ? universityRowsQuery
                : includeStandaloneSkillOs
                    ? skillOsRowsQuery
                    : universityRowsQuery.Where(_ => false);

        var totalCount = await combinedQuery.CountAsync(cancellationToken);

        var descending = string.Equals(request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        var sortedQuery = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "coursecode" => descending
                ? combinedQuery.OrderByDescending(r => r.CourseCode).ThenBy(r => r.Id)
                : combinedQuery.OrderBy(r => r.CourseCode).ThenBy(r => r.Id),
            "title" => descending
                ? combinedQuery.OrderByDescending(r => r.Title).ThenBy(r => r.Id)
                : combinedQuery.OrderBy(r => r.Title).ThenBy(r => r.Id),
            "semester" => descending
                ? combinedQuery.OrderByDescending(r => r.Semester).ThenBy(r => r.DisplayOrder).ThenBy(r => r.CourseCode)
                : combinedQuery.OrderBy(r => r.Semester).ThenBy(r => r.DisplayOrder).ThenBy(r => r.CourseCode),
            "source" => descending
                ? combinedQuery.OrderByDescending(r => r.IsSkillOsCourse ? "SkillOS" : (r.UniversityName ?? ""))
                    .ThenBy(r => r.Title)
                : combinedQuery.OrderBy(r => r.IsSkillOsCourse ? "SkillOS" : (r.UniversityName ?? ""))
                    .ThenBy(r => r.Title),
            "isactive" => descending
                ? combinedQuery.OrderByDescending(r => r.IsActive)
                    .ThenBy(r => r.Semester)
                    .ThenBy(r => r.CourseCode)
                : combinedQuery.OrderBy(r => r.IsActive)
                    .ThenBy(r => r.Semester)
                    .ThenBy(r => r.CourseCode),
            _ => combinedQuery
                .OrderBy(r => r.Semester)
                .ThenBy(r => r.DisplayOrder)
                .ThenBy(r => r.CourseCode),
        };

        var pagedRows = await sortedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        if (pagedRows.Count == 0)
        {
            return new PagedResult<InstituteCourseTableRowDto>
            {
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                Items = []
            };
        }

        var courseIds = pagedRows.Select(r => r.Id).Distinct().ToList();

        var moduleCounts = await _modules.Get()
            .AsNoTracking()
            .Where(m => courseIds.Contains(m.CourseId) && !m.IsDeleted && m.IsActive)
            .GroupBy(m => m.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, cancellationToken);

        var labCounts = await _labs.Get()
            .AsNoTracking()
            .Where(lab => !lab.IsDeleted &&
                          lab.Module != null && !lab.Module.IsDeleted && lab.Module.IsActive &&
                          courseIds.Contains(lab.Module.CourseId))
            .GroupBy(lab => lab.Module!.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, cancellationToken);

        var assignmentCounts = await _assignments.Get()
            .AsNoTracking()
            .Where(a => !a.IsDeleted && a.IsActive &&
                        a.Module != null && !a.Module.IsDeleted && a.Module.IsActive &&
                        courseIds.Contains(a.Module.CourseId))
            .GroupBy(a => a.Module!.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, cancellationToken);

        var resourceCounts = await _resources.Get()
            .AsNoTracking()
            .Where(r => !r.IsDeleted && r.IsActive &&
                        r.Lecture != null && !r.Lecture.IsDeleted && r.Lecture.IsActive &&
                        r.Lecture.Module != null && !r.Lecture.Module.IsDeleted && r.Lecture.Module.IsActive &&
                        courseIds.Contains(r.Lecture.Module.CourseId))
            .GroupBy(r => r.Lecture!.Module!.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, cancellationToken);

        var items = pagedRows.Select(row => new InstituteCourseTableRowDto
        {
            Id = row.Id,
            ProgrammeCourseId = row.ProgrammeCourseId,
            Title = row.Title,
            Slug = row.Slug,
            CourseCode = row.CourseCode,
            DepartmentName = row.DepartmentName,
            UniversityName = row.UniversityName,
            IsSkillOsCourse = row.IsSkillOsCourse,
            FieldOfStudyId = row.FieldOfStudyId,
            Semester = row.Semester,
            Credits = row.Credits,
            TotalModules = moduleCounts.GetValueOrDefault(row.Id, 0),
            TotalLabs = labCounts.GetValueOrDefault(row.Id, 0),
            TotalAssignments = assignmentCounts.GetValueOrDefault(row.Id, 0),
            TotalResources = resourceCounts.GetValueOrDefault(row.Id, 0),
            IsActive = row.IsActive,
            IsPublished = row.IsPublished,
        }).ToList();

        return new PagedResult<InstituteCourseTableRowDto>
        {
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            Items = items
        };
    }
}
