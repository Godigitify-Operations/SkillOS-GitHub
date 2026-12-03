using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class SkillCatalogRepository : BaseRepository<SkillCatalogItem>, ISkillCatalogRepository
{
    public SkillCatalogRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext)
    {
    }

    public async Task<List<SkillCatalogItem>> SearchSuggestionsAsync(
        string? query,
        SkillCategory? category,
        IReadOnlyCollection<string> targetRoles,
        IReadOnlyCollection<string> excludeSkillNames,
        int limit = 15,
        CancellationToken cancellationToken = default)
    {
        var boundedLimit = Math.Clamp(limit, 1, 50);
        var q = query?.Trim().ToLowerInvariant() ?? string.Empty;

        var excludedSet = new HashSet<string>(
            excludeSkillNames.Where(s => !string.IsNullOrWhiteSpace(s)).Select(s => s.Trim()),
            StringComparer.OrdinalIgnoreCase);

        var dbQuery = context.SkillCatalogItems
            .AsNoTracking()
            .Where(s => s.IsActive && s.Status == SkillCatalogStatus.Approved);

        if (category.HasValue)
        {
            dbQuery = dbQuery.Where(s => s.Category == category.Value);
        }

        if (!string.IsNullOrEmpty(q))
        {
            var matchingCategories = SkillCategoryExtensions.MatchBySearchText(q);
            dbQuery = matchingCategories.Count > 0
                ? dbQuery.Where(s =>
                    s.Name.ToLower().Contains(q) ||
                    (s.Aliases != null && s.Aliases.ToLower().Contains(q)) ||
                    matchingCategories.Contains(s.Category))
                : dbQuery.Where(s =>
                    s.Name.ToLower().Contains(q) ||
                    (s.Aliases != null && s.Aliases.ToLower().Contains(q)));

            var matches = await dbQuery
                .OrderByDescending(s => s.Name.ToLower().StartsWith(q))
                .ThenByDescending(s => s.PopularityScore)
                .ThenBy(s => s.DisplayOrder)
                .Take(boundedLimit * 2)
                .ToListAsync(cancellationToken);

            return matches
                .Where(s => !excludedSet.Contains(s.Name))
                .Take(boundedLimit)
                .ToList();
        }

        // Empty query: pull top approved items and prioritize skills aligned with the learner's target roles
        var candidates = await dbQuery
            .OrderByDescending(s => s.PopularityScore)
            .ThenBy(s => s.DisplayOrder)
            .ToListAsync(cancellationToken);

        var roleTokens = targetRoles
            .SelectMany(r => r.Split([' ', '/', '(', ')', ',', '&', '-'], StringSplitOptions.RemoveEmptyEntries))
            .Select(t => t.Trim())
            .Where(t => t.Length >= 2)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        return candidates
            .Where(s => !excludedSet.Contains(s.Name))
            .OrderByDescending(s => ScoreRoleRelevance(s.RelatedRoles, roleTokens))
            .ThenByDescending(s => s.PopularityScore)
            .ThenBy(s => s.DisplayOrder)
            .Take(boundedLimit)
            .ToList();
    }

    public async Task<List<SkillCatalogItem>> GetAllActiveWithCanonicalAsync(CancellationToken cancellationToken = default)
    {
        return await context.SkillCatalogItems
            .AsNoTracking()
            .Include(s => s.CanonicalSkill)
            .Where(s => s.IsActive)
            .ToListAsync(cancellationToken);
    }

    private static int ScoreRoleRelevance(string? relatedRoles, List<string> roleTokens)
    {
        if (string.IsNullOrWhiteSpace(relatedRoles) || roleTokens.Count == 0)
            return 0;

        var score = 0;
        foreach (var token in roleTokens)
        {
            if (relatedRoles.Contains(token, StringComparison.OrdinalIgnoreCase))
            {
                score++;
            }
        }
        return score;
    }
}
