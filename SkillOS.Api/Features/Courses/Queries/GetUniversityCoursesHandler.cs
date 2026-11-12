using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;

namespace SkillOS.Api.Features.Courses.Queries;

public class GetUniversityCoursesHandler : IRequestHandler<GetUniversityCoursesQuery, ErrorOr<UniversityCoursesResponseDto>>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;

    public GetUniversityCoursesHandler(
        ApplicationDbContext dbContext,
        IBlobStorageService blobStorage,
        AppConfiguration configuration)
    {
        _dbContext = dbContext;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
    }

    public async Task<ErrorOr<UniversityCoursesResponseDto>> Handle(
        GetUniversityCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var targetProgramme = await ResolveTargetProgrammeAsync(request, cancellationToken);
        if (targetProgramme is null)
        {
            return new UniversityCoursesResponseDto
            {
                Items = new PagedResult<UniversityCourseSummaryDto>
                {
                    Page = page,
                    PageSize = pageSize,
                    TotalCount = 0,
                    Items = []
                }
            };
        }

        var query = _dbContext.ProgrammeCourses
            .AsNoTracking()
            .Where(pc =>
                !pc.IsDeleted &&
                pc.IsActive &&
                pc.ProgrammeId == targetProgramme.Id &&
                pc.Course != null &&
                !pc.Course.IsDeleted &&
                pc.Course.IsActive &&
                pc.Course.IsPublished);

        if (request.Semester.HasValue)
        {
            query = query.Where(pc => pc.Semester == request.Semester.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var pattern = $"%{request.Search.Trim()}%";
            query = query.Where(pc =>
                EF.Functions.ILike(pc.Course!.Title, pattern) ||
                EF.Functions.ILike(pc.Course.Subtitle, pattern) ||
                EF.Functions.ILike(pc.CourseCode, pattern) ||
                EF.Functions.ILike(pc.Course.Slug, pattern));
        }

        var descending = string.Equals(request.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);
        query = request.SortBy?.ToLowerInvariant() switch
        {
            "rating" => descending
                ? query.OrderByDescending(pc => pc.Course!.AverageRating).ThenBy(pc => pc.DisplayOrder)
                : query.OrderBy(pc => pc.Course!.AverageRating).ThenBy(pc => pc.DisplayOrder),
            "title" => descending
                ? query.OrderByDescending(pc => pc.Course!.Title)
                : query.OrderBy(pc => pc.Course!.Title),
            "hours" => descending
                ? query.OrderByDescending(pc => pc.Course!.TotalHours)
                : query.OrderBy(pc => pc.Course!.TotalHours),
            _ => query.OrderBy(pc => pc.Semester).ThenBy(pc => pc.DisplayOrder).ThenBy(pc => pc.Course!.Title)
        };

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(pc => new UniversityCourseSummaryDto
            {
                Id = pc.Course!.Id,
                Title = pc.Course.Title,
                Slug = pc.Course.Slug,
                Subtitle = pc.Course.Subtitle,
                Category =
                    pc.Course.Category == CourseCategory.ArtificialIntelligence ? "Artificial Intelligence" :
                    pc.Course.Category == CourseCategory.DataScience ? "Data Science" :
                    pc.Course.Category == CourseCategory.FullStackDevelopment ? "Full Stack Development" :
                    pc.Course.Category == CourseCategory.CloudAndDevOps ? "Cloud & DevOps" :
                    pc.Course.Category == CourseCategory.CyberSecurity ? "Cyber Security" :
                    pc.Course.Category == CourseCategory.SystemDesign ? "System Design" :
                    "Other",
                Language =
                    pc.Course.Language == CourseLanguage.English ? "ENGLISH" :
                    pc.Course.Language == CourseLanguage.Hinglish ? "HINGLISH" :
                    pc.Course.Language == CourseLanguage.Hindi ? "HINDI" :
                    "ENGLISH",
                DifficultyLevel =
                    pc.Course.DifficultyLevel == CourseDifficulty.AllLevels ? "All Levels" :
                    pc.Course.DifficultyLevel == CourseDifficulty.Beginner ? "Beginner" :
                    pc.Course.DifficultyLevel == CourseDifficulty.Intermediate ? "Intermediate" :
                    pc.Course.DifficultyLevel == CourseDifficulty.Advanced ? "Advanced" :
                    "All Levels",
                BadgeText = pc.Course.BadgeText,
                DurationWeeks = pc.Course.DurationWeeks,
                TotalHours = pc.Course.TotalHours,
                TotalModules = pc.Course.Modules.Count(m => m.IsActive && !m.IsDeleted),
                TotalLessons = pc.Course.Modules
                    .Where(m => m.IsActive && !m.IsDeleted)
                    .SelectMany(m => m.Lessons)
                    .Count(l => l.IsActive && !l.IsDeleted),
                BasePrice = pc.Course.BasePrice,
                DiscountedPrice = pc.Course.DiscountedPrice,
                ThumbnailUrl = pc.Course.ThumbnailBlob,
                AverageRating = pc.Course.AverageRating,
                TotalRatings = pc.Course.TotalRatings,
                TotalLearners = pc.Course.TotalLearners,
                InstructorName = pc.Course.Instructor != null ? pc.Course.Instructor.Name : null,
                Semester = pc.Semester,
                CourseCode = pc.CourseCode,
                CourseClassification = pc.CourseClassification,
                Credits = pc.Credits,
                DisplayOrder = pc.DisplayOrder
            })
            .ToListAsync(cancellationToken);

        foreach (var item in items)
        {
            item.ThumbnailUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, item.ThumbnailUrl);
        }

        var programmes = await _dbContext.Programmes
            .AsNoTracking()
            .Where(p =>
                !p.IsDeleted &&
                p.IsActive &&
                p.Status == ProgrammeStatus.Active &&
                p.UniversityId == targetProgramme.UniversityId)
            .Select(p => new ProgrammeOptionDto
            {
                Id = p.Id,
                Name = p.Name,
                Code = p.Code,
                Slug = p.Slug,
                CourseCount = p.ProgrammeCourses.Count(pc =>
                    !pc.IsDeleted &&
                    pc.IsActive &&
                    pc.Course != null &&
                    !pc.Course.IsDeleted &&
                    pc.Course.IsActive &&
                    pc.Course.IsPublished)
            })
            .OrderByDescending(p => p.CourseCount)
            .ThenBy(p => p.Name)
            .ToListAsync(cancellationToken);

        var availableSemesters = await _dbContext.ProgrammeCourses
            .AsNoTracking()
            .Where(pc =>
                !pc.IsDeleted &&
                pc.IsActive &&
                pc.ProgrammeId == targetProgramme.Id &&
                pc.Course != null &&
                !pc.Course.IsDeleted &&
                pc.Course.IsActive &&
                pc.Course.IsPublished)
            .Select(pc => pc.Semester)
            .Distinct()
            .OrderBy(s => s)
            .ToListAsync(cancellationToken);

        return new UniversityCoursesResponseDto
        {
            UniversityId = targetProgramme.UniversityId,
            UniversityName = targetProgramme.UniversityName,
            UniversityLogoUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, targetProgramme.UniversityLogoUrl),
            ProgrammeId = targetProgramme.Id,
            ProgrammeName = targetProgramme.ProgrammeName,
            Programmes = programmes,
            AvailableSemesters = availableSemesters,
            Items = new PagedResult<UniversityCourseSummaryDto>
            {
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                Items = items
            }
        };
    }

    private async Task<TargetProgrammeInfo?> ResolveTargetProgrammeAsync(
        GetUniversityCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var programmesQuery = _dbContext.Programmes
            .AsNoTracking()
            .Where(p =>
                !p.IsDeleted &&
                p.IsActive &&
                p.Status == ProgrammeStatus.Active &&
                p.University != null &&
                !p.University.IsDeleted &&
                p.University.IsActive &&
                p.University.IsPublished);

        if (request.ProgrammeId.HasValue)
        {
            return await programmesQuery
                .Where(p => p.Id == request.ProgrammeId.Value)
                .Select(p => new TargetProgrammeInfo(p.Id, p.Name, p.UniversityId, p.University!.Name, p.University.LogoUrl))
                .FirstOrDefaultAsync(cancellationToken);
        }

        if (request.UniversityId.HasValue)
        {
            return await programmesQuery
                .Where(p => p.UniversityId == request.UniversityId.Value)
                .OrderByDescending(p => p.ProgrammeCourses.Any(pc => !pc.IsDeleted && pc.IsActive))
                .ThenBy(p => p.Id)
                .Select(p => new TargetProgrammeInfo(p.Id, p.Name, p.UniversityId, p.University!.Name, p.University.LogoUrl))
                .FirstOrDefaultAsync(cancellationToken);
        }

        return await programmesQuery
            .Where(p => p.ProgrammeCourses.Any(pc =>
                !pc.IsDeleted &&
                pc.IsActive &&
                pc.Course != null &&
                !pc.Course.IsDeleted &&
                pc.Course.IsActive &&
                pc.Course.IsPublished))
            .OrderBy(p => p.Id)
            .Select(p => new TargetProgrammeInfo(p.Id, p.Name, p.UniversityId, p.University!.Name, p.University.LogoUrl))
            .FirstOrDefaultAsync(cancellationToken);
    }

    private sealed record TargetProgrammeInfo(
        int Id,
        string ProgrammeName,
        Guid UniversityId,
        string UniversityName,
        string? UniversityLogoUrl);
}

