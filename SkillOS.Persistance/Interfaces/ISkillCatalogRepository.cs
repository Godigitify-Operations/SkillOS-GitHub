using SkillOS.Domain.Catalog;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Interfaces;

public interface ISkillCatalogRepository : IBaseRepository<SkillCatalogItem>
{
    Task<List<SkillCatalogItem>> SearchSuggestionsAsync(
        string? query,
        SkillCategory? category,
        IReadOnlyCollection<string> targetRoles,
        IReadOnlyCollection<string> excludeSkillNames,
        int limit = 15,
        CancellationToken cancellationToken = default);

    Task<List<SkillCatalogItem>> GetLookupItemsByNamesOrAliasesAsync(
        IReadOnlyCollection<string> rawNames,
        CancellationToken cancellationToken = default);

    Task<int> CountPendingBySubmittedUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task EnsurePendingItemsIdempotentAsync(
        IReadOnlyCollection<SkillCatalogItem> pendingItems,
        CancellationToken cancellationToken = default);

    Task UpdateUsageCountsAndAutoPromoteAsync(
        IReadOnlyCollection<SkillCatalogItem> trackableItems,
        IReadOnlyDictionary<string, int> usageCounts,
        DateTime utcNow,
        CancellationToken cancellationToken = default);
}
