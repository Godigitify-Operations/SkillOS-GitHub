using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using CourseDetail = SkillOS.Domain.Courses.Course;

namespace SkillOS.Persistance.Implementations;

public class CourseDetailRepository : BaseRepository<CourseDetail>, ICourseDetailRepository
{
    public CourseDetailRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}

