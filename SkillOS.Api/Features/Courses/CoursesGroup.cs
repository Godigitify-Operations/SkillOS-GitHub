using FastEndpoints;

namespace SkillOS.Api.Features.Courses;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Courses. Endpoints declare
/// <c>Group&lt;CoursesGroup&gt;()</c> and a route relative to <c>/api/courses</c>.
/// </summary>
public sealed class CoursesGroup : Group
{
    public CoursesGroup()
    {
        Configure("api/courses", ep => ep.Description(x => x.WithTags("Courses")));
    }
}
