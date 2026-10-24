using SkillOS.Domain.User;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class UserRoleRepository : BaseRepository<UserRole>, IUserRoleRepository
{
    public UserRoleRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext) { }
}
