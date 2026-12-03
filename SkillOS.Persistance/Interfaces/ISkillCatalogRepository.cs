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

    Task<List<SkillCatalogItem>> GetAllActiveWithCanonicalAsync(CancellationToken cancellationToken = default);
}
