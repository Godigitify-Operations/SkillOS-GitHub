using FastEndpoints;

namespace SkillOS.Api.Features.LearnerCourses;

public sealed class LearnerCoursesGroup : Group
{
    public LearnerCoursesGroup()
    {
        Configure("api/learner", ep => ep.Description(x => x.WithTags("Learner Courses")));
    }
}
