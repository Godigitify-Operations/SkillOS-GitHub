using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Persistance;

namespace SkillOS.Api.Features.InstituteCourses.Queries;

public class GetInstituteCoursesTableHandler : IRequestHandler<GetInstituteCoursesTableQuery, ErrorOr<PagedResult<InstituteCourseTableRowDto>>>
{
    private readonly ApplicationDbContext _dbContext;

    public GetInstituteCoursesTableHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<PagedResult<InstituteCourseTableRowDto>>> Handle(
        GetInstituteCoursesTableQuery request,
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

        var items = await orderedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(pc => new InstituteCourseTableRowDto
            {
                Id = pc.Course!.Id,
                Title = pc.Course.Title,
                Slug = pc.Course.Slug,
                CourseCode = pc.CourseCode,
                DepartmentName = pc.Programme!.FieldOfStudy != null ? pc.Programme.FieldOfStudy.Name : pc.Programme.Name,
                FieldOfStudyId = pc.Programme.FieldOfStudyId,
                Semester = pc.Semester,
                Credits = pc.Credits,
                TotalModules = pc.Course.Modules.Count(m => !m.IsDeleted && m.IsActive),
                TotalLabs = pc.Course.Modules
                    .Where(m => !m.IsDeleted && m.IsActive)
                    .SelectMany(m => m.Lessons)
                    .Count(l => !l.IsDeleted && l.IsActive && l.Lab != null && !l.Lab.IsDeleted),
                TotalAssignments = pc.Course.Modules
                    .Where(m => !m.IsDeleted && m.IsActive)
                    .SelectMany(m => m.Lessons)
                    .SelectMany(l => l.Assignments)
                    .Count(a => !a.IsDeleted && a.IsActive),
                TotalResources = pc.Course.Modules
                    .Where(m => !m.IsDeleted && m.IsActive)
                    .SelectMany(m => m.Lessons)
                    .SelectMany(l => l.Resources)
                    .Count(r => !r.IsDeleted && r.IsActive),
                IsActive = pc.IsActive && pc.Course.IsActive
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<InstituteCourseTableRowDto>
        {
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            Items = items
        };
    }
}

