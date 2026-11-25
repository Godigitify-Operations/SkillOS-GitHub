using FastEndpoints;

namespace SkillOS.Api.Features.InstituteStudents;

public sealed class InstituteStudentsGroup : Group
{
    public InstituteStudentsGroup()
    {
        Configure("api/institute/students", ep => ep.Description(x => x.WithTags("Institute Students")));
    }
}
