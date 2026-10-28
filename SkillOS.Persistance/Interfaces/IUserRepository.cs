using SkillOS.Domain.User;

namespace SkillOS.Persistance.Interfaces;

public interface IUserRepository:IBaseRepository<User>
{
    Task<bool> RotateRefreshTokenAsync(Guid userId, string oldHashedToken, string newHashedToken, DateTime newExpiresAt, CancellationToken cancellationToken = default);
}
