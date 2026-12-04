using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Interfaces;

public interface ISkillPassportRepository : IBaseRepository<SkillPassport>
{
    Task<SkillPassport?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    Task<SkillPassport?> GetFullByUserIdAsync(Guid userId, bool trackChanges = false, CancellationToken cancellationToken = default);
    Task<SkillPassport?> GetPublicByHandleAsync(string handle, CancellationToken cancellationToken = default);
    Task<bool> HandleExistsAsync(string handle, Guid? excludePassportId = null, CancellationToken cancellationToken = default);
    Task<(SkillPassport? Passport, bool HandleConflict)> TryCreateOrGetExistingAsync(SkillPassport passport, CancellationToken cancellationToken = default);
    Task<bool> TryUpdateAsync(SkillPassport passport, CancellationToken cancellationToken = default);
}
