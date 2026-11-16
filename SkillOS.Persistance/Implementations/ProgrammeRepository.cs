using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class ProgrammeRepository : BaseRepository<Programme>, IProgrammeRepository
{
    public ProgrammeRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
