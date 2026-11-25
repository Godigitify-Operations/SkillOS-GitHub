using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Extensions;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;

namespace SkillOS.Api.Features.Courses.Queries.GetUniversityCourses;

public class GetUniversityCoursesHandler : IRequestHandler<GetUniversityCoursesQuery, ErrorOr<UniversityCoursesResponseDto>>
{
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeRepository _programmes;
    private readonly IBlobStorageService _blobStorage;
    private readonly IMemoryCache _cache;
    private readonly string _publicContainer;

    public GetUniversityCoursesHandler(
        IProgrammeCourseRepository programmeCourses,
        IProgrammeRepository programmes,
        IBlobStorageService blobStorage,
        IMemoryCache cache,
        AppConfiguration configuration)
    {
        _programmeCourses = programmeCourses;
        _programmes = programmes;
        _blobStorage = blobStorage;
        _cache = cache;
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

        var query = _programmeCourses.Get()
            .Where(pc =>
                pc.IsActive &&
                pc.ProgrammeId == targetProgramme.Id &&
                pc.Course != null &&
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
        var projectedQuery = query.ProjectToType<UniversityCourseSummaryDto>();

        var sortedQuery = request.SortBy?.ToLowerInvariant() switch
        {
            "rating" or "averagerating" => descending
                ? projectedQuery.OrderByDescending(pc => pc.AverageRating).ThenBy(pc => pc.DisplayOrder)
                : projectedQuery.OrderBy(pc => pc.AverageRating).ThenBy(pc => pc.DisplayOrder),
            "title" => descending
                ? projectedQuery.OrderByDescending(pc => pc.Title)
                : projectedQuery.OrderBy(pc => pc.Title),
            "hours" or "totalhours" => descending
                ? projectedQuery.OrderByDescending(pc => pc.TotalHours)
                : projectedQuery.OrderBy(pc => pc.TotalHours),
            _ => descending
                ? projectedQuery.OrderByDescending(pc => pc.DisplayOrder).ThenBy(pc => pc.Title)
                : projectedQuery.OrderBy(pc => pc.DisplayOrder).ThenBy(pc => pc.Title)
        };

        var totalCount = await sortedQuery.CountAsync(cancellationToken);
        var items = await sortedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var pagedItems = new PagedResult<UniversityCourseSummaryDto>
        {
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            Items = items
        };

        foreach (var item in pagedItems.Items)
        {
            item.ThumbnailUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, item.ThumbnailUrl);
        }

        var programmesCacheKey = $"ref:uni-programmes:{targetProgramme.UniversityId}";
        var programmes = await _cache.GetOrCreateAsync(
            programmesCacheKey,
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                return await _programmes.Get()
                    .Where(p =>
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
                            pc.IsActive &&
                            pc.Course != null &&
                            pc.Course.IsActive &&
                            pc.Course.IsPublished)
                    })
                    .OrderByDescending(p => p.CourseCount)
                    .ThenBy(p => p.Name)
                    .ToListAsync(cancellationToken);
            }) ?? [];

        var semestersCacheKey = $"ref:prog-semesters:{targetProgramme.Id}";
        var availableSemesters = await _cache.GetOrCreateAsync(
            semestersCacheKey,
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                return await _programmeCourses.Get()
                    .Where(pc =>
                        pc.IsActive &&
                        pc.ProgrammeId == targetProgramme.Id &&
                        pc.Course != null &&
                        pc.Course.IsActive &&
                        pc.Course.IsPublished)
                    .Select(pc => pc.Semester)
                    .Distinct()
                    .OrderBy(s => s)
                    .ToListAsync(cancellationToken);
            }) ?? [];

        return new UniversityCoursesResponseDto
        {
            UniversityId = targetProgramme.UniversityId,
            UniversityName = targetProgramme.UniversityName,
            UniversityLogoUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, targetProgramme.UniversityLogoUrl),
            ProgrammeId = targetProgramme.Id,
            ProgrammeName = targetProgramme.ProgrammeName,
            Programmes = programmes,
            AvailableSemesters = availableSemesters,
            Items = pagedItems
        };
    }

    private async Task<TargetProgrammeInfo?> ResolveTargetProgrammeAsync(
        GetUniversityCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var programmesQuery = _programmes.Get()
            .Where(p =>
                p.IsActive &&
                p.Status == ProgrammeStatus.Active &&
                p.University != null &&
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
                .OrderByDescending(p => p.ProgrammeCourses.Any(pc => pc.IsActive))
                .ThenBy(p => p.Id)
                .Select(p => new TargetProgrammeInfo(p.Id, p.Name, p.UniversityId, p.University!.Name, p.University.LogoUrl))
                .FirstOrDefaultAsync(cancellationToken);
        }

        return await programmesQuery
            .Where(p => p.ProgrammeCourses.Any(pc =>
                pc.IsActive &&
                pc.Course != null &&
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
