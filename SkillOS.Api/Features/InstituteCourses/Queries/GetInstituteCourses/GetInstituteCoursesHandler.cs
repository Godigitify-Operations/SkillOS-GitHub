using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Persistance;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourses;

public class GetInstituteCoursesHandler : IRequestHandler<GetInstituteCoursesQuery, ErrorOr<PagedResult<InstituteCourseTableRowDto>>>
{
    private readonly ApplicationDbContext _dbContext;

    public GetInstituteCoursesHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<PagedResult<InstituteCourseTableRowDto>>> Handle(
        GetInstituteCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var query = _dbContext.ProgrammeCourses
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
            query = query.Where(pc => pc.Programme!.FieldOfStudyId == request.FieldOfStudyId.Value);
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

        var isDescending = string.Equals(request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        var orderedQuery = request.SortBy?.ToLowerInvariant() switch
        {
            "title" => isDescending ? query.OrderByDescending(pc => pc.Course!.Title) : query.OrderBy(pc => pc.Course!.Title),
            "coursecode" or "code" => isDescending ? query.OrderByDescending(pc => pc.CourseCode) : query.OrderBy(pc => pc.CourseCode),
            "credits" => isDescending ? query.OrderByDescending(pc => pc.Credits) : query.OrderBy(pc => pc.Credits),
            "semester" => isDescending
                ? query.OrderByDescending(pc => pc.Semester).ThenBy(pc => pc.DisplayOrder)
                : query.OrderBy(pc => pc.Semester).ThenBy(pc => pc.DisplayOrder),
            _ => query.OrderBy(pc => pc.Semester).ThenBy(pc => pc.DisplayOrder)
        };

        var pagedRows = await orderedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(pc => new
            {
                Id = pc.Course!.Id,
                Title = pc.Course.Title,
                Slug = pc.Course.Slug,
                CourseCode = pc.CourseCode,
                DepartmentName = pc.Programme!.FieldOfStudy != null ? pc.Programme.FieldOfStudy.Name : pc.Programme.Name,
                FieldOfStudyId = pc.Programme.FieldOfStudyId,
                Semester = pc.Semester,
                Credits = pc.Credits,
                IsActive = pc.IsActive && pc.Course.IsActive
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

        var moduleCounts = await _dbContext.CourseCurriculumModules
            .AsNoTracking()
            .Where(m => courseIds.Contains(m.CourseId) && !m.IsDeleted && m.IsActive)
            .GroupBy(m => m.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, cancellationToken);

        var labCounts = await _dbContext.CourseLabs
            .AsNoTracking()
            .Where(lab => !lab.IsDeleted &&
                          lab.Lesson != null && !lab.Lesson.IsDeleted && lab.Lesson.IsActive &&
                          lab.Lesson.Module != null && !lab.Lesson.Module.IsDeleted && lab.Lesson.Module.IsActive &&
                          courseIds.Contains(lab.Lesson.Module.CourseId))
            .GroupBy(lab => lab.Lesson!.Module!.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, cancellationToken);

        var assignmentCounts = await _dbContext.CourseAssignments
            .AsNoTracking()
            .Where(a => !a.IsDeleted && a.IsActive &&
                        a.Lesson != null && !a.Lesson.IsDeleted && a.Lesson.IsActive &&
                        a.Lesson.Module != null && !a.Lesson.Module.IsDeleted && a.Lesson.Module.IsActive &&
                        courseIds.Contains(a.Lesson.Module.CourseId))
            .GroupBy(a => a.Lesson!.Module!.CourseId)
            .Select(g => new { CourseId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CourseId, x => x.Count, cancellationToken);

        var resourceCounts = await _dbContext.CourseResources
            .AsNoTracking()
            .Where(r => !r.IsDeleted && r.IsActive &&
                        r.Lesson != null && !r.Lesson.IsDeleted && r.Lesson.IsActive &&
                        r.Lesson.Module != null && !r.Lesson.Module.IsDeleted && r.Lesson.Module.IsActive &&
                        courseIds.Contains(r.Lesson.Module.CourseId))
            .GroupBy(r => r.Lesson!.Module!.CourseId)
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
            IsActive = row.IsActive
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

