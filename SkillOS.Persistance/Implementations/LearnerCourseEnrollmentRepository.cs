using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LearnerCourseEnrollmentRepository : BaseRepository<LearnerCourseEnrollment>, ILearnerCourseEnrollmentRepository
{
    public LearnerCourseEnrollmentRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext)
    {
    }
}
