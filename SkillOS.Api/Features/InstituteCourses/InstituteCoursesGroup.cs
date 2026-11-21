using FastEndpoints;

namespace SkillOS.Api.Features.InstituteCourses;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/InstituteCourses. Endpoints declare
/// <c>Group&lt;InstituteCoursesGroup&gt;()</c> and a route relative to <c>/api/institute</c>.
/// </summary>
public sealed class InstituteCoursesGroup : Group
{
    public InstituteCoursesGroup()
    {
        Configure("api/institute", ep => ep.Description(x => x.WithTags("Institute Courses")));
    }
}
