using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class ProgrammeIntakeRepository : BaseRepository<ProgrammeIntake>, IProgrammeIntakeRepository
{
    public ProgrammeIntakeRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
