using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Interfaces;

public interface ISkillPassportSkillRepository : IBaseRepository<SkillPassportSkill>
{
    Task<SkillPassportSkill?> GetByIdForUserAsync(Guid skillId, Guid userId, CancellationToken cancellationToken = default);

    Task<List<SkillPassportSkill>> GetActiveByPassportIdAsync(
        Guid passportId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    void StageAdd(SkillPassportSkill entity);
    void StageBulkAdd(IEnumerable<SkillPassportSkill> entities);
    void StageSoftDelete(SkillPassportSkill entity);
    void StageBulkSoftDelete(IEnumerable<SkillPassportSkill> entities);

    Task<Dictionary<string, int>> CountDistinctPassportsBySkillNamesAsync(
        IReadOnlyCollection<string> skillNames,
        CancellationToken cancellationToken = default);
}
