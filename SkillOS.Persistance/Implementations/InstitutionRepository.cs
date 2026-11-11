using SkillOS.Domain.Catalog;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class InstitutionRepository : BaseRepository<Institution>, IInstitutionRepository
{
    public InstitutionRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
