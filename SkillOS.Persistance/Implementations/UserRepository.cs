using System;
using SkillOS.Domain.User;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Implementations;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class UserRepository: BaseRepository<User>, IUserRepository
{
    public UserRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
