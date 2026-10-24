using SkillOS.Domain.User;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class MenuRepository : BaseRepository<Menu>, IMenuRepository
{
    public MenuRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext) { }
}
