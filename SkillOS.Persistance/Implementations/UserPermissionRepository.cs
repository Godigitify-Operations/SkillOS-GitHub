using SkillOS.Domain.User;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class UserPermissionRepository : BaseRepository<UserPermission>, IUserPermissionRepository
{
    public UserPermissionRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext) { }
}
