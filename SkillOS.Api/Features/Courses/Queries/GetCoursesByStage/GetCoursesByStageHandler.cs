using System;
using System.Collections.Generic;
using System.Linq;
using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.Courses.DTOs;

namespace SkillOS.Api.Features.Courses.Queries.GetCoursesByStage;

public class GetCoursesByStageHandler : IRequestHandler<GetCoursesByStageQuery, ErrorOr<CoursesByStageResponseDto>>
{
    private readonly ICourseRepository _courses;
    private readonly IMemoryCache _cache;

    public GetCoursesByStageHandler(ICourseRepository courses, IMemoryCache cache)
    {
        _courses = courses;
        _cache = cache;
    }

    public async Task<ErrorOr<CoursesByStageResponseDto>> Handle(
        GetCoursesByStageQuery request,
        CancellationToken cancellationToken)
    {
        var coursesByStage = await _cache.GetOrCreateAsync(
            "ref:courses-by-stage",
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(15);
                var dbCourses = await _courses.Get()
                    .Where(c => !c.IsDeleted && c.IsActive)
                    .OrderBy(c => c.DisplayOrder)
                    .ToListAsync(cancellationToken);

                var dict = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);

                foreach (var group in dbCourses.GroupBy(c => c.Stage, StringComparer.OrdinalIgnoreCase))
                {
                    var list = group.Select(c => c.Name).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
                    if (!list.Contains("Other", StringComparer.OrdinalIgnoreCase))
                    {
                        list.Add("Other");
                    }
                    dict[group.Key] = list;
                }

                return dict;
            }) ?? new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);

        if (string.IsNullOrWhiteSpace(request.Stage))
        {
            var allCourses = coursesByStage.Values.SelectMany(x => x).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            if (!allCourses.Contains("Other", StringComparer.OrdinalIgnoreCase))
            {
                allCourses.Add("Other");
            }

            return new CoursesByStageResponseDto
            {
                Courses = allCourses,
                CoursesByStage = coursesByStage
            };
        }

        if (coursesByStage.TryGetValue(request.Stage.Trim(), out var specificCourses))
        {
            return new CoursesByStageResponseDto
            {
                Stage = request.Stage,
                Courses = specificCourses,
                CoursesByStage = coursesByStage
            };
        }

        return new CoursesByStageResponseDto
        {
            Stage = request.Stage,
            Courses = new List<string> { "Other" },
            CoursesByStage = coursesByStage
        };
    }
}
