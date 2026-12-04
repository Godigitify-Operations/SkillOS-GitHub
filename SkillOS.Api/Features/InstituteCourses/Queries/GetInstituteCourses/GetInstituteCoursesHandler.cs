using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourses;

public class GetInstituteCoursesHandler : IRequestHandler<GetInstituteCoursesQuery, ErrorOr<PagedResult<InstituteCourseTableRowDto>>>
{
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly ICourseCurriculumModuleRepository _modules;
    private readonly ICourseLabRepository _labs;
    private readonly ICourseAssignmentRepository _assignments;
    private readonly ICourseResourceRepository _resources;

    public GetInstituteCoursesHandler(
        IProgrammeCourseRepository programmeCourses,
        ICourseCurriculumModuleRepository modules,
        ICourseLabRepository labs,
        ICourseAssignmentRepository assignments,
        ICourseResourceRepository resources)
    {
        _programmeCourses = programmeCourses;
        _modules = modules;
        _labs = labs;
        _assignments = assignments;
        _resources = resources;
    }

    public async Task<ErrorOr<PagedResult<InstituteCourseTableRowDto>>> Handle(
        GetInstituteCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var query = _programmeCourses.Get()
            .AsNoTracking()
            .Where(pc =>
                !pc.IsDeleted &&
                pc.IsActive &&
                pc.Course != null &&
                !pc.Course.IsDeleted &&
                pc.Programme != null &&
                !pc.Programme.IsDeleted);

        if (request.UniversityId.HasValue)
        {
            query = query.Where(pc => pc.Programme!.UniversityId == request.UniversityId.Value);
        }

        if (request.Semester.HasValue)
        {
            query = query.Where(pc => pc.Semester == request.Semester.Value);
        }

        if (request.FieldOfStudyId.HasValue)
        {
            query = query.Where(pc => pc.ProgrammeId == request.FieldOfStudyId.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var searchPattern = $"%{request.Search.Trim()}%";
            query = query.Where(pc =>
                EF.Functions.ILike(pc.Course!.Title, searchPattern) ||
                EF.Functions.ILike(pc.CourseCode, searchPattern) ||
                EF.Functions.ILike(pc.Programme!.Name, searchPattern));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var descending = string.Equals(request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        var sortedQuery = request.SortBy?.Trim().ToLowerInvariant() switch
        {
            "coursecode" => descending
                ? query.OrderByDescending(pc => pc.CourseCode).ThenBy(pc => pc.Id)
                : query.OrderBy(pc => pc.CourseCode).ThenBy(pc => pc.Id),
            "title" => descending
                ? query.OrderByDescending(pc => pc.Course!.Title).ThenBy(pc => pc.Id)
                : query.OrderBy(pc => pc.Course!.Title).ThenBy(pc => pc.Id),
            "semester" => descending
                ? query.OrderByDescending(pc => pc.Semester).ThenBy(pc => pc.DisplayOrder).ThenBy(pc => pc.CourseCode)
                : query.OrderBy(pc => pc.Semester).ThenBy(pc => pc.DisplayOrder).ThenBy(pc => pc.CourseCode),
            "isactive" => descending
                ? query.OrderByDescending(pc => pc.IsActive && (pc.Course == null || pc.Course.IsActive))
                    .ThenBy(pc => pc.Semester)
                    .ThenBy(pc => pc.CourseCode)
                : query.OrderBy(pc => pc.IsActive && (pc.Course == null || pc.Course.IsActive))
                    .ThenBy(pc => pc.Semester)
                    .ThenBy(pc => pc.CourseCode),
            _ => query
                .OrderBy(pc => pc.Semester)
                .ThenBy(pc => pc.DisplayOrder)
                .ThenBy(pc => pc.CourseCode),
        };

        var pagedRows = await sortedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(pc => new
            {
                Id = pc.Course!.Id,
                Title = pc.Course.Title,
                Slug = pc.Course.Slug,
                CourseCode = pc.CourseCode,
                DepartmentName = pc.Programme!.Name,
                FieldOfStudyId = pc.ProgrammeId,
                Semester = pc.Semester,
                Credits = pc.Credits.HasValue ? (int)pc.Credits.Value : 0,
                IsActive = pc.IsActive && (pc.Course == null || pc.Course.IsActive),
            })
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
            Title = row.Title,
            Slug = row.Slug,
            CourseCode = row.CourseCode,
            DepartmentName = row.DepartmentName,
            FieldOfStudyId = row.FieldOfStudyId,
            Semester = row.Semester,
            Credits = row.Credits,
            TotalModules = moduleCounts.GetValueOrDefault(row.Id, 0),
            TotalLabs = labCounts.GetValueOrDefault(row.Id, 0),
            TotalAssignments = assignmentCounts.GetValueOrDefault(row.Id, 0),
            TotalResources = resourceCounts.GetValueOrDefault(row.Id, 0),
            IsActive = row.IsActive,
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
