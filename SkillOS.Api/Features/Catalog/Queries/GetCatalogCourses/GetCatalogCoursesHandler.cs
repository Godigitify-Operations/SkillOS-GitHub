using System;
using System.Collections.Generic;
using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.Catalog.DTOs;

namespace SkillOS.Api.Features.Catalog.Queries.GetCatalogCourses;

public class GetCatalogCoursesHandler : IRequestHandler<GetCatalogCoursesQuery, ErrorOr<CoursesCatalogResponse>>
{
    private readonly ICourseRepository _courses;

    public GetCatalogCoursesHandler(ICourseRepository courses)
    {
        _courses = courses;
    }

    public async Task<ErrorOr<CoursesCatalogResponse>> Handle(
        GetCatalogCoursesQuery request,
        CancellationToken cancellationToken)
    {
        var dbCourses = await _courses.Get()
            .Where(c => !c.IsDeleted && c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .ToListAsync(cancellationToken);

        var coursesByStage = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);

        foreach (var group in dbCourses.GroupBy(c => c.Stage, StringComparer.OrdinalIgnoreCase))
        {
            var list = group.Select(c => c.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
            {
                list.Add("Other");
            }
            coursesByStage[group.Key] = list;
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
