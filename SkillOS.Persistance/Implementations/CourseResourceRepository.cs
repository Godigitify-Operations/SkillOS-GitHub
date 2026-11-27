using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseResourceRepository : BaseRepository<CourseResource>, ICourseResourceRepository
{
    public CourseResourceRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
