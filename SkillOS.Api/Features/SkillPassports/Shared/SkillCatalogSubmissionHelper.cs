using SkillOS.Domain.Catalog;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.SkillPassports.Shared;

public static class SkillCatalogSubmissionHelper
{
    public const int MaxSkillsPerPassport = 60;
    public const int MaxPendingSubmissionsPerUser = 30;

    public sealed class CatalogLookupMaps
    {
        public Dictionary<string, SkillCatalogItem> ActiveByName { get; } = new(StringComparer.OrdinalIgnoreCase);
        public Dictionary<string, SkillCatalogItem> MergedTargetByName { get; } = new(StringComparer.OrdinalIgnoreCase);
        public Dictionary<string, SkillCatalogItem> BlockedOrInactiveByName { get; } = new(StringComparer.OrdinalIgnoreCase);
        public Dictionary<string, SkillCatalogItem> ApprovedByAlias { get; } = new(StringComparer.OrdinalIgnoreCase);
        public List<SkillCatalogItem> AllItems { get; } = [];
    }

    public sealed record ResolvedCatalogSkill(
        string Name,
        SkillCategory Category,
        string IconKey,
        SkillCatalogItem? CatalogItem,
        bool IsNewPending);

    public static CatalogLookupMaps BuildLookupMaps(List<SkillCatalogItem> items)
    {
        var maps = new CatalogLookupMaps();
        maps.AllItems.AddRange(items);

        foreach (var item in items)
        {
            var trimmedName = item.Name.Trim();
            if (item.IsActive && item.Status is SkillCatalogStatus.Approved or SkillCatalogStatus.Pending)
            {
                maps.ActiveByName.TryAdd(trimmedName, item);
            }
            else if (item.Status == SkillCatalogStatus.Rejected &&
                     item.CanonicalSkill is { IsActive: true, Status: SkillCatalogStatus.Approved })
            {
                maps.MergedTargetByName.TryAdd(trimmedName, item.CanonicalSkill);
            }
            else
            {
                // Covers Rejected items without a canonical target and IsActive = false rows
                // so we never attempt a duplicate insert into ix_tbl_skill_catalog_name_lower.
                maps.BlockedOrInactiveByName.TryAdd(trimmedName, item);
            }
        }

        foreach (var item in items.Where(i => i.IsActive && i.Status == SkillCatalogStatus.Approved))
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

    public static bool TryResolveFromMaps(
        string cleanName,
        SkillCategory? explicitCategory,
        CatalogLookupMaps maps,
        out ResolvedCatalogSkill resolved)
    {
        if (maps.MergedTargetByName.TryGetValue(cleanName, out var mergedTarget))
        {
            resolved = new ResolvedCatalogSkill(
                mergedTarget.Name,
                explicitCategory ?? mergedTarget.Category,
                mergedTarget.IconKey ?? SkillPassportInitializer.NormalizeIconKey(mergedTarget.Name),
                mergedTarget,
                IsNewPending: false);
            return true;
        }

        if (maps.ActiveByName.TryGetValue(cleanName, out var existing))
        {
            resolved = new ResolvedCatalogSkill(
                existing.Name,
                explicitCategory ?? existing.Category,
                existing.IconKey ?? SkillPassportInitializer.NormalizeIconKey(existing.Name),
                existing,
                IsNewPending: false);
            return true;
        }

        if (maps.BlockedOrInactiveByName.TryGetValue(cleanName, out var blockedOrInactive))
        {
            resolved = new ResolvedCatalogSkill(
                blockedOrInactive.Name,
                explicitCategory ?? blockedOrInactive.Category,
                blockedOrInactive.IconKey ?? SkillPassportInitializer.NormalizeIconKey(blockedOrInactive.Name),
                blockedOrInactive,
                IsNewPending: false);
            return true;
        }

        if (maps.ApprovedByAlias.TryGetValue(cleanName, out var aliasTarget))
        {
            resolved = new ResolvedCatalogSkill(
                aliasTarget.Name,
                explicitCategory ?? aliasTarget.Category,
                aliasTarget.IconKey ?? SkillPassportInitializer.NormalizeIconKey(aliasTarget.Name),
                aliasTarget,
                IsNewPending: false);
            return true;
        }

        resolved = default!;
        return false;
    }

    public static ResolvedCatalogSkill ResolveOrCreatePending(
        string rawName,
        SkillCategory? explicitCategory,
        Guid submittedByUserId,
        CatalogLookupMaps maps)
    {
        var clean = NormalizeInputName(rawName);

        if (TryResolveFromMaps(clean, explicitCategory, maps, out var existingResolved))
        {
            return existingResolved;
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
            DisplayOrder = 0,
            IsActive = true,
            IsDeleted = false,
            CreatedAt = DateTime.UtcNow,
        };

        maps.ActiveByName[clean] = pending;
        maps.AllItems.Add(pending);

        return new ResolvedCatalogSkill(clean, category, iconKey, pending, IsNewPending: true);
    }

    public static string NormalizeInputName(string rawName)
    {
        var clean = rawName.Trim();
        return clean.Length > 80 ? clean[..80] : clean;
    }

    /// <summary>
    /// Recomputes distinct learner usage counts in SQL for non-seed / pending skills and promotes
    /// any Pending skill to Approved once it reaches <see cref="SkillCatalogItem.AutoPromotionThreshold"/>.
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

        var affectedSet = new HashSet<string>(distinctAffected, StringComparer.OrdinalIgnoreCase);

        var trackableItems = catalogItems
            .Where(item =>
                item.IsActive &&
                item.Status != SkillCatalogStatus.Rejected &&
                !(item.Source == SkillCatalogSource.Seed && item.Status == SkillCatalogStatus.Approved) &&
                affectedSet.Contains(item.Name))
            .ToList();

        if (trackableItems.Count == 0)
        {
            return;
        }

        var trackableNames = trackableItems
            .Select(t => t.Name)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var usageCounts = await passportSkillRepository.CountDistinctPassportsBySkillNamesAsync(
            trackableNames,
            cancellationToken);

        await catalogRepository.UpdateUsageCountsAndAutoPromoteAsync(
            trackableItems,
            usageCounts,
            DateTime.UtcNow,
            cancellationToken);
    }
}
