using SkillOS.Domain.Catalog;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.SkillPassports.Shared;

public static class SkillCatalogSubmissionHelper
{
    public sealed class CatalogLookupMaps
    {
        public Dictionary<string, SkillCatalogItem> ActiveByName { get; } = new(StringComparer.OrdinalIgnoreCase);
        public Dictionary<string, SkillCatalogItem> MergedTargetByName { get; } = new(StringComparer.OrdinalIgnoreCase);
        public Dictionary<string, SkillCatalogItem> ApprovedByAlias { get; } = new(StringComparer.OrdinalIgnoreCase);
        public List<SkillCatalogItem> AllItems { get; } = [];
    }

    public sealed record ResolvedCatalogSkill(
        string Name,
        SkillCategory Category,
        string IconKey,
        SkillCatalogItem CatalogItem,
        bool IsNewPending);

    public static CatalogLookupMaps BuildLookupMaps(List<SkillCatalogItem> items)
    {
        var maps = new CatalogLookupMaps();
        maps.AllItems.AddRange(items);

        foreach (var item in items)
        {
            if (item.Status is SkillCatalogStatus.Approved or SkillCatalogStatus.Pending)
            {
                maps.ActiveByName.TryAdd(item.Name.Trim(), item);
            }
            else if (item.Status == SkillCatalogStatus.Rejected &&
                     item.CanonicalSkill is { IsActive: true, Status: SkillCatalogStatus.Approved })
            {
                maps.MergedTargetByName.TryAdd(item.Name.Trim(), item.CanonicalSkill);
            }
        }

        foreach (var item in items.Where(i => i.Status == SkillCatalogStatus.Approved))
        {
            if (string.IsNullOrWhiteSpace(item.Aliases)) continue;

            var aliasTokens = item.Aliases
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

            foreach (var alias in aliasTokens)
            {
                if (!maps.ActiveByName.ContainsKey(alias))
                {
                    maps.ApprovedByAlias.TryAdd(alias, item);
                }
            }
        }

        return maps;
    }

    public static ResolvedCatalogSkill ResolveOrCreatePending(
        string rawName,
        SkillCategory? explicitCategory,
        Guid submittedByUserId,
        CatalogLookupMaps maps)
    {
        var clean = rawName.Trim();
        if (clean.Length > 80)
        {
            clean = clean[..80];
        }

        if (maps.MergedTargetByName.TryGetValue(clean, out var mergedTarget))
        {
            return new ResolvedCatalogSkill(
                mergedTarget.Name,
                explicitCategory ?? mergedTarget.Category,
                mergedTarget.IconKey ?? SkillPassportInitializer.NormalizeIconKey(mergedTarget.Name),
                mergedTarget,
                IsNewPending: false);
        }

        if (maps.ActiveByName.TryGetValue(clean, out var existing))
        {
            return new ResolvedCatalogSkill(
                existing.Name,
                explicitCategory ?? existing.Category,
                existing.IconKey ?? SkillPassportInitializer.NormalizeIconKey(existing.Name),
                existing,
                IsNewPending: false);
        }

        if (maps.ApprovedByAlias.TryGetValue(clean, out var aliasTarget))
        {
            return new ResolvedCatalogSkill(
                aliasTarget.Name,
                explicitCategory ?? aliasTarget.Category,
                aliasTarget.IconKey ?? SkillPassportInitializer.NormalizeIconKey(aliasTarget.Name),
                aliasTarget,
                IsNewPending: false);
        }

        var category = explicitCategory ?? SkillPassportInitializer.ResolveCategory(clean);
        var iconKey = SkillPassportInitializer.NormalizeIconKey(clean);
        if (iconKey.Length > 60)
        {
            iconKey = iconKey[..60];
        }

        var pending = new SkillCatalogItem
        {
            Id = Guid.CreateVersion7(),
            Name = clean,
            Category = category,
            IconKey = iconKey,
            Status = SkillCatalogStatus.Pending,
            Source = SkillCatalogSource.UserSubmitted,
            SubmittedByUserId = submittedByUserId,
            DistinctUserCount = 0,
            PopularityScore = 10,
            DisplayOrder = maps.AllItems.Count + 1,
            IsActive = true,
            IsDeleted = false,
            CreatedAt = DateTime.UtcNow,
        };

        maps.ActiveByName[clean] = pending;
        maps.AllItems.Add(pending);

        return new ResolvedCatalogSkill(clean, category, iconKey, pending, IsNewPending: true);
    }

    /// <summary>
    /// Recomputes distinct learner usage counts for affected skills and promotes any Pending
    /// skill to Approved once it reaches <see cref="SkillCatalogItem.AutoPromotionThreshold"/>.
    /// </summary>
    public static async Task RefreshUsageAndAutoPromoteAsync(
        IReadOnlyCollection<string> affectedNames,
        List<SkillCatalogItem> catalogItems,
        ISkillCatalogRepository catalogRepository,
        ISkillPassportSkillRepository passportSkillRepository,
        CancellationToken cancellationToken)
    {
        var distinctAffected = affectedNames
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (distinctAffected.Count == 0 || catalogItems.Count == 0)
        {
            return;
        }

        var usageCounts = await passportSkillRepository.CountDistinctPassportsBySkillNamesAsync(
            distinctAffected,
            cancellationToken);

        var affectedSet = new HashSet<string>(distinctAffected, StringComparer.OrdinalIgnoreCase);
        var toUpdate = new List<SkillCatalogItem>();
        var utcNow = DateTime.UtcNow;

        foreach (var item in catalogItems)
        {
            if (item.Status == SkillCatalogStatus.Rejected || !affectedSet.Contains(item.Name))
            {
                continue;
            }

            var newCount = usageCounts.TryGetValue(item.Name.ToLowerInvariant(), out var count) ? count : 0;
            var promoted = item.Status == SkillCatalogStatus.Pending &&
                           newCount >= SkillCatalogItem.AutoPromotionThreshold;

            if (item.DistinctUserCount == newCount && !promoted)
            {
                continue;
            }

            item.DistinctUserCount = newCount;
            if (promoted)
            {
                item.Status = SkillCatalogStatus.Approved;
                item.ApprovedAt ??= utcNow;
                item.PopularityScore = Math.Max(item.PopularityScore, 40);
            }

            item.UpdatedAt = utcNow;
            item.CanonicalSkill = null;
            toUpdate.Add(item);
        }

        if (toUpdate.Count > 0)
        {
            await catalogRepository.BulkUpdateAsync(toUpdate, cancellationToken);
        }
    }
}
