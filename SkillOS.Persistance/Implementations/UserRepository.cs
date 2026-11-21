using System;
using SkillOS.Domain.User;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Implementations;
using SkillOS.Persistance.Interfaces;

using Microsoft.EntityFrameworkCore;

namespace SkillOS.Persistance.Implementations;

public class UserRepository: BaseRepository<User>, IUserRepository
{
    public UserRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }

    /// <summary>Compare-and-swap rotation: Postgres row locking lets only one concurrent request win.</summary>
    public async Task<bool> RotateRefreshTokenAsync(
        Guid userId,
        string oldHashedToken,
        string newHashedToken,
        DateTime newExpiresAt,
        CancellationToken cancellationToken = default)
    {
        var rows = await context.Set<User>()
            .Where(u => u.Id == userId && u.RefreshToken == oldHashedToken)
            .ExecuteUpdateAsync(s => s
                .SetProperty(u => u.RefreshToken, newHashedToken)
                .SetProperty(u => u.RefreshTokenExpiresAt, newExpiresAt)
                .SetProperty(u => u.UpdatedAt, DateTime.UtcNow),
                cancellationToken);

        return rows > 0;
    }
}
