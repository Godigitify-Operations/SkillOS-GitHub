using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseAssignmentRepository : BaseRepository<CourseAssignment>, ICourseAssignmentRepository
{
    public CourseAssignmentRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
