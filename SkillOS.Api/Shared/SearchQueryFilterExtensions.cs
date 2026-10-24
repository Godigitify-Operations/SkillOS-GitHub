using System.Collections.Concurrent;
using System.Reflection;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Shared;

/// <summary>
/// Promotes flat query-string keys that don't map to a known query property
/// into the query's <see cref="ISearchQuery.Filters"/> bag, enabling dynamic
/// per-field filtering (e.g. <c>?name=foo&amp;status=Active</c>) without each
/// endpoint having to enumerate its own reserved keys.
/// </summary>
public static class SearchQueryFilterExtensions
{
    // Reserved keys for a query are simply its own public property names.
    // Cached per concrete query type to avoid repeated reflection.
    private static readonly ConcurrentDictionary<Type, HashSet<string>> ReservedKeysCache = new();

    /// <summary>
    /// Copies any query-string entry whose key is neither a known property of the
    /// query nor a bound <c>Filters[...]</c> entry into <see cref="ISearchQuery.Filters"/>.
    /// </summary>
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
