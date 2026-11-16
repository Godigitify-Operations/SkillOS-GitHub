using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseDetailRepository : BaseRepository<CourseDetail>, ICourseDetailRepository
{
    public CourseDetailRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
