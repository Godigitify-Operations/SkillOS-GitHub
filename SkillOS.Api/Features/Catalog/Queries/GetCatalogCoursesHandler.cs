using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Catalog.DTOs;
using SkillOS.Persistance;
using SkillOS.Persistance.Seeding;

namespace SkillOS.Api.Features.Catalog.Queries;

public class GetCatalogCoursesHandler : IRequestHandler<GetCatalogCoursesQuery, ErrorOr<CoursesCatalogResponse>>
{
    private readonly ApplicationDbContext _dbContext;

    public GetCatalogCoursesHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<CoursesCatalogResponse>> Handle(
        GetCatalogCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var dbCourses = await _dbContext.Courses
            .AsNoTracking()
            .Where(c => !c.IsDeleted && c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .ToListAsync(cancellationToken);

        var coursesByStage = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);

        if (dbCourses.Count > 0)
        {
            foreach (var group in dbCourses.GroupBy(c => c.Stage, StringComparer.OrdinalIgnoreCase))
            {
                var list = group.Select(c => c.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
                {
                    list.Add("Other");
                }
                coursesByStage[group.Key] = list;
            }
        }
        else
        {
            var isTableEmpty = !await _dbContext.Courses.IgnoreQueryFilters().AnyAsync(cancellationToken);
            if (isTableEmpty)
            {
                var dataDir = CatalogDatabaseSeeder.GetDataDirectory();
                if (dataDir != null)
                {
                    var coursesFile = Path.Combine(dataDir, "courses.json");
                    if (File.Exists(coursesFile))
                    {
                        var json = await File.ReadAllTextAsync(coursesFile, cancellationToken);
                        var raw = JsonSerializer.Deserialize<Dictionary<string, List<string>>>(json);
                        if (raw != null)
                        {
                            foreach (var (k, v) in raw)
                            {
                                var list = v.ToList();
                                if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
                                {
                                    list.Add("Other");
                                }
                                coursesByStage[k] = list;
                            }
                        }
                    }
                }
            }
        }

        if (string.IsNullOrWhiteSpace(request.Stage))
        {
            var allCourses = coursesByStage.Values.SelectMany(x => x).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            if (!allCourses.Contains("Other", StringComparer.OrdinalIgnoreCase))
            {
                allCourses.Add("Other");
            }

            return new CoursesCatalogResponse
            {
                Courses = allCourses,
                CoursesByStage = coursesByStage
            };
        }

        if (coursesByStage.TryGetValue(request.Stage.Trim(), out var specificCourses))
        {
            return new CoursesCatalogResponse
            {
                Stage = request.Stage,
                Courses = specificCourses,
                CoursesByStage = coursesByStage
            };
        }

        return new CoursesCatalogResponse
        {
            Stage = request.Stage,
            Courses = new List<string> { "Other" },
            CoursesByStage = coursesByStage
        };
    }
}
