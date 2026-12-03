using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.SkillPassport;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class SkillPassportSkillRepository : BaseRepository<SkillPassportSkill>, ISkillPassportSkillRepository
{
    public SkillPassportSkillRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext)
    {
    }

    public async Task<SkillPassportSkill?> GetByIdForUserAsync(
        Guid skillId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await context.SkillPassportSkills
            .FirstOrDefaultAsync(
                s => s.Id == skillId && s.IsActive && s.SkillPassport != null && s.SkillPassport.UserId == userId,
                cancellationToken);
    }

    public async Task<List<SkillPassportSkill>> GetActiveByPassportIdAsync(
        Guid passportId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        IQueryable<SkillPassportSkill> query = context.SkillPassportSkills
            .Where(s => s.SkillPassportId == passportId && s.IsActive)
            .OrderBy(s => s.DisplayOrder);

        return trackChanges
            ? await query.ToListAsync(cancellationToken)
            : await query.AsNoTracking().ToListAsync(cancellationToken);
    }

    public void StageAdd(SkillPassportSkill entity)
    {
        SetAuditFields(entity, isUpdate: false);
        context.SkillPassportSkills.Add(entity);
    }

    public void StageBulkAdd(IEnumerable<SkillPassportSkill> entities)
    {
        foreach (var entity in entities)
        {
            SetAuditFields(entity, isUpdate: false);
            context.SkillPassportSkills.Add(entity);
        }
    }

    public void StageSoftDelete(SkillPassportSkill entity)
    {
        entity.IsDeleted = true;
        SetAuditFields(entity, isUpdate: true);
        context.SkillPassportSkills.Update(entity);
    }

    public void StageBulkSoftDelete(IEnumerable<SkillPassportSkill> entities)
    {
        foreach (var entity in entities)
        {
            entity.IsDeleted = true;
            SetAuditFields(entity, isUpdate: true);
            context.SkillPassportSkills.Update(entity);
        }
    }

    public async Task<Dictionary<string, int>> CountDistinctPassportsBySkillNamesAsync(
        IReadOnlyCollection<string> skillNames,
        CancellationToken cancellationToken = default)
    {
        var normalizedTargets = skillNames
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        if (normalizedTargets.Count == 0)
        {
            return new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        }

        return await context.SkillPassportSkills
            .AsNoTracking()
            .Where(s => s.IsActive &&
                        s.SkillPassport != null &&
                        !s.SkillPassport.IsDeleted &&
                        s.SkillPassport.IsActive &&
                        normalizedTargets.Contains(s.SkillName.ToLower()))
            .GroupBy(s => s.SkillName.ToLower())
            .Select(g => new
            {
                Name = g.Key,
                Count = g.Select(x => x.SkillPassportId).Distinct().Count(),
            })
            .ToDictionaryAsync(x => x.Name, x => x.Count, StringComparer.OrdinalIgnoreCase, cancellationToken);
    }
}
