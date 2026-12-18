using ErrorOr;
using Mapster;
using MediatR;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Extensions;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Storage.Interfaces;
using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Features.Courses.Shared;

namespace SkillOS.Api.Features.Courses.Queries.GetCourses;

public class GetCoursesHandler : IRequestHandler<GetCoursesQuery, ErrorOr<PagedResult<CourseSummaryDto>>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IBlobStorageService _blobStorage;
    private readonly string _publicContainer;

    public GetCoursesHandler(
        ICourseDetailRepository courses,
        IBlobStorageService blobStorage,
        AppConfiguration configuration)
    {
        _courses = courses;
        _blobStorage = blobStorage;
        _publicContainer = configuration.Storage.PublicContainer;
    }

    public async Task<ErrorOr<PagedResult<CourseSummaryDto>>> Handle(
        GetCoursesQuery request,
        CancellationToken cancellationToken)
    {
        // Anonymous: always published, active and not deleted, whatever the request says.
        request.IncludeDeleted = false;
        request.IsActive = true;

        var query = _courses.Get()
            .ApplyGlobalFilters(request)
            .Where(c => c.IsPublished && !c.ProgrammeCourses.Any());

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            foreach (var token in request.Search.Trim().ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries))
            {
                query = query.Where(c =>
                    c.Title.ToLower().Contains(token) ||
                    (c.CourseCode != null && c.CourseCode.ToLower().Contains(token)) ||
                    c.Subtitle.ToLower().Contains(token) ||
                    (c.Instructor != null && c.Instructor.Name.ToLower().Contains(token)));
            }
        }

        query = query
            .ApplyDynamicFilters(request)
            .ApplyDynamicSort(request, defaultSortBy: "CreatedAt", defaultDirection: "desc");

        var result = await query
            .ProjectToType<CourseSummaryDto>()
            .ApplyPaginationAsync(request, cancellationToken);

        foreach (var item in result.Items)
        {
            item.ThumbnailUrl = CourseMediaHelper.ResolveBlobUrl(_blobStorage, _publicContainer, item.ThumbnailUrl);
        }

        return result;
    }
}
