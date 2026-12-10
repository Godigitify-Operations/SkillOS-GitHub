using SkillOS.Domain.Common;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class FieldOfStudyRepository : BaseRepository<FieldOfStudy>, IFieldOfStudyRepository
{
    public FieldOfStudyRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
