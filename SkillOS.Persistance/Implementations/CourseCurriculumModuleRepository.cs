using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseCurriculumModuleRepository : BaseRepository<CourseCurriculumModule>, ICourseCurriculumModuleRepository
{
    public CourseCurriculumModuleRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
