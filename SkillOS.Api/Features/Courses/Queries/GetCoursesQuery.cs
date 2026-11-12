using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.Courses.Queries;

public class GetCoursesQuery : SearchQuery<CourseSummaryDto>
{
    public GetCoursesQuery()
    {
        PageSize = 20;
        SortBy = "CreatedAt";
        SortDirection = "desc";
    }
}
