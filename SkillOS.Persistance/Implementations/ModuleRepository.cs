using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using UserModule = SkillOS.Domain.User.Module;

namespace SkillOS.Persistance.Implementations;

public class ModuleRepository : BaseRepository<UserModule>, IModuleRepository
{
    public ModuleRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext) { }
}
