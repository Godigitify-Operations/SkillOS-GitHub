using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstructorRepository : BaseRepository<Instructor>, IInstructorRepository
{
    public InstructorRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
