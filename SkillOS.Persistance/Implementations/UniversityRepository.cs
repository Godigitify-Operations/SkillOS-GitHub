using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class UniversityRepository : BaseRepository<University>, IUniversityRepository
{
    public UniversityRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
