using FastEndpoints;

namespace SkillOS.Api.Features.Courses;

public sealed class CoursesGroup : Group
{
    public CoursesGroup()
    {
        Configure("api/courses", ep => ep.Description(x => x.WithTags("Courses")));
    }
}
