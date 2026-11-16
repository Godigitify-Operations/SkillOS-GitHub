using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class ProgrammeCourseRepository : BaseRepository<ProgrammeCourse>, IProgrammeCourseRepository
{
    public ProgrammeCourseRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
