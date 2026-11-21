using FastEndpoints;

namespace SkillOS.Api.Features.InstituteCourses;

public sealed class InstituteCoursesGroup : Group
{
    public InstituteCoursesGroup()
    {
        Configure("api/institute", ep => ep.Description(x => x.WithTags("Institute Courses")));
    }
}
