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
                s => s.Id == skillId && s.SkillPassport != null && s.SkillPassport.UserId == userId,
                cancellationToken);
    }

    public async Task<List<SkillPassportSkill>> GetActiveByPassportIdAsync(
        Guid passportId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        IQueryable<SkillPassportSkill> query = context.SkillPassportSkills
            .Where(s => s.SkillPassportId == passportId && !s.IsDeleted)
            .OrderBy(s => s.DisplayOrder);

        return trackChanges
            ? await query.ToListAsync(cancellationToken)
            : await query.AsNoTracking().ToListAsync(cancellationToken);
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

        var rows = await context.SkillPassportSkills
            .AsNoTracking()
            .Where(s => normalizedTargets.Contains(s.SkillName.ToLower()))
            .Select(s => new { LowerName = s.SkillName.ToLower(), s.SkillPassportId })
            .Distinct()
            .ToListAsync(cancellationToken);

        return rows
            .GroupBy(r => r.LowerName)
            .ToDictionary(g => g.Key, g => g.Count(), StringComparer.OrdinalIgnoreCase);
    }
}
