using SkillOS.Domain.Common;
using SkillOS.Api.Features.Courses.DTOs;

namespace SkillOS.Api.Features.Courses.Queries.GetCourses;

public class GetCoursesQuery : SearchQuery<CourseSummaryDto>
{
    public GetCoursesQuery()
    {
        PageSize = 20;
        SortBy = "CreatedAt";
        SortDirection = "desc";
    }
}
