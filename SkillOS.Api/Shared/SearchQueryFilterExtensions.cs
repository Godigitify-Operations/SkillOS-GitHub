using System.Collections.Concurrent;
using System.Reflection;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Shared;

/// <summary>Moves unknown query-string keys into the query's Filters bag (e.g. ?name=foo).</summary>
public static class SearchQueryFilterExtensions
{
    private static readonly ConcurrentDictionary<Type, HashSet<string>> ReservedKeysCache = new();

    public static void PromoteUnknownQueryKeysToFilters(this ISearchQuery req, IQueryCollection query)
    {
        if (query.Count == 0) return;

        var reservedKeys = ReservedKeysCache.GetOrAdd(req.GetType(), static type =>
            new HashSet<string>(
                type.GetProperties(BindingFlags.Public | BindingFlags.Instance).Select(p => p.Name),
                StringComparer.OrdinalIgnoreCase));

        req.Filters ??= new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

        foreach (var kvp in query)
        {
            var key = kvp.Key;
            if (string.IsNullOrWhiteSpace(key)) continue;
            if (reservedKeys.Contains(key)) continue;
            if (key.StartsWith("Filters[", StringComparison.OrdinalIgnoreCase)) continue;

            var value = kvp.Value.ToString();
            if (string.IsNullOrWhiteSpace(value)) continue;

            req.Filters[key] = value;
        }
    }
}
