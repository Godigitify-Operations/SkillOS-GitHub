using System.Collections.Concurrent;
using System.Linq.Expressions;
using System.Reflection;
using SkillOS.Domain.Base;
using SkillOS.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace SkillOS.Persistance.Extensions;

/// <summary>
/// Extension methods for applying global filters and pagination from SearchQuery to IQueryable.
/// </summary>
public static class SearchQueryExtensions
{
    /// <summary>
    /// Applies the optional, per-request global toggles to a queryable. Tenant isolation
    /// (InstituteId) and soft-delete (IsDeleted) are enforced globally by EF Core named query
    /// filters in <see cref="ApplicationDbContext"/> — they are NOT re-implemented here.
    /// <para>
    /// When <see cref="SearchQuery{TResponse}.IncludeDeleted"/> is true this ignores only the
    /// soft-delete named filter, so deleted rows become visible while tenant isolation stays
    /// enforced by EF. <see cref="SearchQuery{TResponse}.IsActive"/> is an opt-in filter and is
    /// applied here when set.
    /// </para>
    /// </summary>
    public static IQueryable<TEntity> ApplyGlobalFilters<TEntity, TResponse>(
        this IQueryable<TEntity> query,
        SearchQuery<TResponse> searchQuery)
        where TEntity : class
    {
        if (searchQuery.IncludeDeleted && typeof(AuditableBase).IsAssignableFrom(typeof(TEntity)))
        {
            // Ignore ONLY the soft-delete filter — tenant isolation remains enforced by EF.
            query = query.IgnoreQueryFilters(new[] { ApplicationDbContext.SoftDeleteQueryFilter });
        }

        // IsActive is an opt-in per-request filter (not a global always-on filter).
        if (searchQuery.IsActive.HasValue && typeof(BaseEntity).IsAssignableFrom(typeof(TEntity)))
        {
            var isActive = searchQuery.IsActive.Value;
            query = query.Where(e => EF.Property<bool>(e, "IsActive") == isActive);
        }

        return query;
    }

    // Cached string properties per response type, for the free-text search projection below.
    private static readonly ConcurrentDictionary<Type, PropertyInfo[]> SearchableStringProps = new();
    private static readonly MethodInfo StringToLower =
        typeof(string).GetMethod(nameof(string.ToLower), Type.EmptyTypes)!;
    private static readonly MethodInfo StringContains =
        typeof(string).GetMethod(nameof(string.Contains), new[] { typeof(string) })!;
    private static readonly MethodInfo StringStartsWith =
        typeof(string).GetMethod(nameof(string.StartsWith), new[] { typeof(string) })!;
    private static readonly ConstantExpression NullString = Expression.Constant(null, typeof(string));

    /// <summary>
    /// Applies the free-text <see cref="SearchQuery{TResponse}.Search"/> term across every string
    /// property of the projected response type. Call it AFTER Mapster's <c>ProjectToType</c> so the
    /// flattened/mapped fields (e.g. <c>LearnerName = First + " " + Last</c>) are searchable — this
    /// is what makes a full name like "Veeransh Singh" match even though it lives in separate
    /// columns. The term is split into whitespace tokens; a row matches when EVERY token is contained
    /// (case-insensitive) in AT LEAST ONE field — i.e. AND across tokens, OR across fields. A single
    /// word behaves like a plain Contains. No-op when Search is blank.
    /// </summary>
    public static IQueryable<TResponse> ApplySearch<TResponse>(
        this IQueryable<TResponse> query,
        SearchQuery<TResponse> searchQuery)
        where TResponse : class
    {
        if (string.IsNullOrWhiteSpace(searchQuery.Search))
            return query;

        var props = SearchableStringProps.GetOrAdd(typeof(TResponse), static t =>
            t.GetProperties(BindingFlags.Public | BindingFlags.Instance)
             .Where(p => p.PropertyType == typeof(string) && p.CanRead)
             .ToArray());

        if (props.Length == 0)
            return query;

        foreach (var token in searchQuery.Search.ToLower().Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var parameter = Expression.Parameter(typeof(TResponse), "e");
            var tokenConst = Expression.Constant(token, typeof(string));
            Expression? predicate = null;

            foreach (var prop in props)
            {
                // member != null && member.ToLower().Contains(token)
                var member = Expression.Property(parameter, prop);
                var match = Expression.AndAlso(
                    Expression.NotEqual(member, NullString),
                    Expression.Call(Expression.Call(member, StringToLower), StringContains, tokenConst));

                predicate = predicate is null ? match : Expression.OrElse(predicate, match);
            }

            query = query.Where(Expression.Lambda<Func<TResponse, bool>>(predicate!, parameter));
        }

        return query;
    }

    /// <summary>
    /// Applies filters from <see cref="SearchQuery{TResponse}.Filters"/> to the queryable
    /// by reflecting against <typeparamref name="TEntity"/>'s public properties.
    /// String properties use a case-insensitive Contains (so partial matches and values with
    /// spaces work, e.g. ?name=Excellence Club). Numeric properties (int/long/decimal/… and their
    /// nullable variants) use a <b>prefix</b> match (typing <c>1</c> matches 1, 10, 12) so numeric
    /// column filters behave like the text ones. Every other supported type (enum, bool, Guid,
    /// DateTime/DateOnly and their nullable variants) uses exact equality.
    /// Property name lookup is case-insensitive. Unknown properties and unparseable values are
    /// silently ignored so a client can't break the query with bad input.
    /// Multiple entries are combined with AND.
    /// <para>
    /// Call this on the ENTITY query for entity-column filters, or — via
    /// <see cref="ApplyResponseQueryAsync{TResponse}"/> — on the projected response so joined /
    /// computed columns (e.g. <c>ZoneName</c>, <c>DistancePolicy</c>) become filterable too. The
    /// matching logic is shared, so both paths get the string-Contains / numeric-prefix behaviour.
    /// </para>
    /// </summary>
    public static IQueryable<TEntity> ApplyDynamicFilters<TEntity, TResponse>(
        this IQueryable<TEntity> query,
        SearchQuery<TResponse> searchQuery)
        where TEntity : class
        => query.ApplyFilters(searchQuery.Filters);

    /// <summary>
    /// Shared filter core: reflects the requested keys against <typeparamref name="T"/> (an entity OR a
    /// projected response) and ANDs a predicate per resolvable key. All predicates translate to SQL.
    ///
    /// <list type="table">
    /// <item><term>string</term><description>case-insensitive Contains</description></item>
    /// <item><term>collection column</term><description>overlap — <c>?categories=1,7</c></description></item>
    /// <item><term>scalar, several values</term><description>IN — <c>?schemeType=1,5</c></description></item>
    /// <item><term><c>from..to</c></term><description>inclusive range, either end optional</description></item>
    /// <item><term>numeric, one value</term><description>prefix match</description></item>
    /// <item><term>anything else</term><description>exact equality</description></item>
    /// </list>
    ///
    /// A dotted key walks a navigation (<c>provider.slug</c>). Strings are excluded from the comma
    /// and <c>..</c> splits — <c>?name=Excellence, Club</c> is one name.
    /// </summary>
    private static IQueryable<T> ApplyFilters<T>(this IQueryable<T> query, Dictionary<string, string>? filters)
    {
        if (filters is null || filters.Count == 0)
            return query;

        var type = typeof(T);

        foreach (var kvp in filters)
        {
            if (string.IsNullOrWhiteSpace(kvp.Key) || string.IsNullOrWhiteSpace(kvp.Value))
                continue;

            var parameter = Expression.Parameter(type, "e");

            // Dotted keys walk navigations: ?provider.slug=..., ?provider.providerType=1,3.
            var propertyAccess = ResolvePath(parameter, kvp.Key);

            if (propertyAccess is null)
                continue;

            var propertyType = propertyAccess.Type;
            Expression body;

            if (propertyType != typeof(string) && TryGetElementType(propertyType, out var elementType))
            {
                // Npgsql compiles Any(x => values.Contains(x)) to the && overlap operator, which
                // is what a GIN index on the column answers.
                var overlap = BuildOverlap(propertyAccess, elementType, Split(kvp.Value));
                if (overlap is null)
                    continue;

                body = overlap;
            }
            else if (propertyType != typeof(string) && kvp.Value.Contains(RangeSeparator))
            {
                // ?applicationDeadline=2026-01-01..2026-12-31, ?monthlyStipend=1000.., ?x=..500
                var range = BuildRange(propertyAccess, propertyType, kvp.Value);
                if (range is null)
                    continue;

                body = range;
            }
            else if (propertyType != typeof(string) && kvp.Value.Contains(','))
            {
                // Without this a facet backed by a scalar column could only ever be single-select.
                var inList = BuildIn(propertyAccess, propertyType, Split(kvp.Value));
                if (inList is null)
                    continue;

                body = inList;
            }
            else if (propertyType == typeof(string))
            {
                // Case-insensitive Contains for strings — EF translates ToLower().Contains(...)
                // to a parameterised LIKE so it runs in SQL, not in memory.
                var raw = kvp.Value.Trim().ToLower();
                var toLowerCall = Expression.Call(propertyAccess, StringToLower);
                var containsCall = Expression.Call(toLowerCall, StringContains, Expression.Constant(raw));
                var notNull = Expression.NotEqual(propertyAccess, NullString);
                body = Expression.AndAlso(notNull, containsCall);
            }
            else if (IsNumeric(propertyType))
            {
                // Numeric columns filter by prefix so typing "1" matches 10, 12, 100 (the client sends
                // these as text). CAST the column to text (Npgsql translates the parameterless ToString()
                // to a SQL cast) and LIKE 'value%' via string.StartsWith.
                var raw = kvp.Value.Trim();
                var underlying = Nullable.GetUnderlyingType(propertyType);

                if (underlying is null)
                {
                    var toStringCall = Expression.Call(propertyAccess, propertyType.GetMethod(nameof(object.ToString), Type.EmptyTypes)!);
                    body = Expression.Call(toStringCall, StringStartsWith, Expression.Constant(raw));
                }
                else
                {
                    // Nullable numeric: HasValue && Value.ToString().StartsWith(value)
                    var hasValue = Expression.Property(propertyAccess, "HasValue");
                    var value = Expression.Property(propertyAccess, "Value");
                    var toStringCall = Expression.Call(value, underlying.GetMethod(nameof(object.ToString), Type.EmptyTypes)!);
                    var startsWith = Expression.Call(toStringCall, StringStartsWith, Expression.Constant(raw));
                    body = Expression.AndAlso(hasValue, startsWith);
                }
            }
            else
            {
                if (!TryConvertValue(kvp.Value, propertyType, out var converted))
                    continue;

                var constant = Expression.Constant(converted, propertyType);
                body = Expression.Equal(propertyAccess, constant);
            }

            var lambda = Expression.Lambda<Func<T, bool>>(body, parameter);
            query = query.Where(lambda);
        }

        return query;
    }

    // ── Multi-value support ─────────────────────────────────────────────────────────────────────

    private static readonly MethodInfo EnumerableAny = typeof(Enumerable)
        .GetMethods(BindingFlags.Public | BindingFlags.Static)
        .Single(m => m.Name == nameof(Enumerable.Any) && m.GetParameters().Length == 2);

    /// <summary>Repeated query keys arrive already joined by <c>StringValues.ToString()</c>, so one
    /// path covers <c>?x=1&amp;x=7</c> and <c>?x=1,7</c>.</summary>
    private static string[] Split(string value)
        => value.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    /// <summary>
    /// The element type of a collection property. Navigation collections resolve here too, but their
    /// elements are entities <see cref="TryConvertValue"/> cannot produce, so those filters are
    /// skipped rather than mis-applied.
    /// </summary>
    private static bool TryGetElementType(Type type, out Type elementType)
    {
        elementType = typeof(object);

        var enumerable = type.GetInterfaces()
            .Append(type)
            .FirstOrDefault(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IEnumerable<>));

        if (enumerable is null)
            return false;

        elementType = enumerable.GetGenericArguments()[0];
        return true;
    }

    /// <summary>
    /// <c>e.Column.Any(x =&gt; values.Contains(x))</c>. Null when any segment fails to convert, so a
    /// malformed filter is skipped whole rather than narrowed to the half that parsed.
    /// </summary>
    private static Expression? BuildOverlap(Expression propertyAccess, Type elementType, string[] raw)
    {
        // Strings match case-insensitively, like every other text filter here.
        var isString = elementType == typeof(string);

        var values = BuildValueList(raw, elementType, isString);
        if (values is null)
            return null;

        var x = Expression.Parameter(elementType, "x");
        Expression member = isString ? Expression.Call(x, StringToLower) : x;

        var contains = Expression.Call(
            Expression.Constant(values, values.GetType()),
            values.GetType().GetMethod(nameof(List<int>.Contains), [elementType])!,
            member);

        return Expression.Call(EnumerableAny.MakeGenericMethod(elementType), propertyAccess, Expression.Lambda(contains, x));
    }

    private const string RangeSeparator = "..";

    /// <summary>
    /// <c>e.Column &gt;= from &amp;&amp; e.Column &lt;= to</c>, either end optional.
    ///
    /// Nulls are excluded, as SQL comparison does — a scholarship with no deadline is not "before
    /// 31 Oct". A column where null must SURVIVE the comparison needs its own declared filter.
    /// Nullable columns go through HasValue/Value rather than a lifted comparison, which would give
    /// the lambda a <c>bool?</c> body.
    /// </summary>
    private static Expression? BuildRange(Expression propertyAccess, Type propertyType, string value)
    {
        var parts = value.Split(RangeSeparator, 2, StringSplitOptions.TrimEntries);
        if (parts.Length != 2)
            return null;

        var underlying = Nullable.GetUnderlyingType(propertyType);
        var isNullable = underlying is not null;
        var comparand = underlying ?? propertyType;

        // A range over an enum, bool or Guid is a typo, not an intent.
        if (comparand.IsEnum || comparand == typeof(bool) || comparand == typeof(Guid))
            return null;

        var operand = isNullable ? Expression.Property(propertyAccess, "Value") : propertyAccess;
        Expression? body = null;

        if (!string.IsNullOrWhiteSpace(parts[0]))
        {
            if (!TryConvertValue(parts[0], comparand, out var from))
                return null;

            body = Expression.GreaterThanOrEqual(operand, Expression.Constant(from, comparand));
        }

        if (!string.IsNullOrWhiteSpace(parts[1]))
        {
            if (!TryConvertValue(parts[1], comparand, out var to))
                return null;

            var upper = Expression.LessThanOrEqual(operand, Expression.Constant(to, comparand));
            body = body is null ? upper : Expression.AndAlso(body, upper);
        }

        // "..", with nothing either side, is not a filter.
        if (body is null)
            return null;

        return isNullable
            ? Expression.AndAlso(Expression.Property(propertyAccess, "HasValue"), body)
            : body;
    }

    /// <summary><c>values.Contains(e.Column)</c> — a SQL IN over a single-valued column.</summary>
    private static Expression? BuildIn(Expression propertyAccess, Type propertyType, string[] raw)
    {
        var values = BuildValueList(raw, propertyType, lowerStrings: false);
        if (values is null)
            return null;

        return Expression.Call(
            Expression.Constant(values, values.GetType()),
            values.GetType().GetMethod(nameof(List<int>.Contains), [propertyType])!,
            propertyAccess);
    }

    /// <summary>Converts every segment to <paramref name="elementType"/>, or null if any fails.</summary>
    private static System.Collections.IList? BuildValueList(string[] raw, Type elementType, bool lowerStrings)
    {
        var list = (System.Collections.IList)Activator.CreateInstance(typeof(List<>).MakeGenericType(elementType))!;

        foreach (var segment in raw)
        {
            if (!TryConvertValue(lowerStrings ? segment.ToLower() : segment, elementType, out var converted))
                return null;

            list.Add(converted);
        }

        return list.Count == 0 ? null : list;
    }

    private static bool IsNumeric(Type type)
    {
        type = Nullable.GetUnderlyingType(type) ?? type;
        return type == typeof(int) || type == typeof(long) || type == typeof(short) || type == typeof(byte)
            || type == typeof(sbyte) || type == typeof(uint) || type == typeof(ulong) || type == typeof(ushort)
            || type == typeof(decimal) || type == typeof(double) || type == typeof(float);
    }

    /// <summary>
    /// Applies dynamic ordering based on <see cref="SearchQuery{TResponse}.SortBy"/>
    /// and <see cref="SearchQuery{TResponse}.SortDirection"/>. Falls back to
    /// <paramref name="defaultSortBy"/> / <paramref name="defaultDirection"/> when SortBy
    /// is missing or not a property on <typeparamref name="TEntity"/>.
    /// </summary>
    public static IQueryable<TEntity> ApplyDynamicSort<TEntity, TResponse>(
        this IQueryable<TEntity> query,
        SearchQuery<TResponse> searchQuery,
        string defaultSortBy = "CreatedAt",
        string defaultDirection = "desc")
        where TEntity : class
        => query.ApplySort(searchQuery.SortBy, searchQuery.SortDirection, defaultSortBy, defaultDirection);

    /// <summary>
    /// Shared sort core: resolves <paramref name="sortBy"/> (falling back to <paramref name="defaultSortBy"/>)
    /// against <typeparamref name="T"/> and orders by it. Works for an entity OR a projected response, so
    /// sorting on joined / computed columns (e.g. <c>BusNo</c>, <c>TotalStops</c>) resolves when applied to
    /// the projection.
    /// </summary>
    private static IQueryable<T> ApplySort<T>(
        this IQueryable<T> query,
        string? sortBy,
        string direction,
        string defaultSortBy,
        string defaultDirection)
    {
        var type = typeof(T);

        PropertyInfo? property = null;

        if (!string.IsNullOrWhiteSpace(sortBy))
        {
            property = ResolveProperty(type, sortBy);
        }

        if (property is null)
        {
            property = ResolveProperty(type, defaultSortBy);
            direction = defaultDirection;
        }

        if (property is null)
            return query;

        var parameter = Expression.Parameter(type, "e");
        var propertyAccess = Expression.Property(parameter, property);
        var lambda = Expression.Lambda(propertyAccess, parameter);

        var methodName = string.Equals(direction, "desc", StringComparison.OrdinalIgnoreCase)
            ? nameof(Queryable.OrderByDescending)
            : nameof(Queryable.OrderBy);

        var resultExpr = Expression.Call(
            typeof(Queryable),
            methodName,
            new[] { type, property.PropertyType },
            query.Expression,
            Expression.Quote(lambda));

        return query.Provider.CreateQuery<T>(resultExpr);
    }

    /// <summary>
    /// Search + filter + sort applied to a PROJECTED response query (after Mapster's <c>ProjectToType</c>),
    /// returning the shaped <see cref="IQueryable{TResponse}"/> so the handler still calls
    /// <see cref="ApplyPaginationAsync"/> itself: free-text <see cref="ApplySearch"/> across every string
    /// field, then <see cref="ApplyDynamicFilters"/> (string-Contains / numeric-prefix / exact), then
    /// <see cref="ApplyDynamicSort"/> — all translated to SQL.
    /// <para>
    /// This is the ONE call a handler swaps in to make search / filters / sort work over joined and computed
    /// columns: because it runs against the response DTO (which flattens <c>VehicleNo</c>, <c>ZoneName</c>,
    /// <c>DistancePolicy</c>, <c>BusNo</c>, <c>TotalStops</c>, …) those fields resolve automatically — no
    /// per-handler, per-field code. Any module can adopt it by projecting first, calling this, then paging.
    /// </para>
    /// </summary>
    public static IQueryable<TResponse> ApplyResponseFilters<TResponse>(
        this IQueryable<TResponse> query,
        SearchQuery<TResponse> searchQuery,
        string defaultSortBy = "CreatedAt",
        string defaultDirection = "desc")
        where TResponse : class
        => query
            .ApplySearch(searchQuery)
            .ApplyFilters(searchQuery.Filters)
            .ApplySort(searchQuery.SortBy, searchQuery.SortDirection, defaultSortBy, defaultDirection);

    /// <summary>Two hops covers "the thing this row belongs to" without letting a query string
    /// chain joins indefinitely.</summary>
    private const int MaxPathDepth = 2;

    /// <summary>
    /// Resolves a filter key to a member access, walking navigations for a dotted key
    /// (<c>provider.slug</c> → <c>e.Provider.Slug</c>). Null when a segment names nothing readable,
    /// which is how an unknown key stays a skipped filter rather than an error. No null guard is
    /// needed: EF renders the chain as a LEFT JOIN.
    /// </summary>
    private static Expression? ResolvePath(Expression root, string key)
    {
        var segments = key.Split('.', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        if (segments.Length == 0 || segments.Length > MaxPathDepth)
            return null;

        var access = root;

        foreach (var segment in segments)
        {
            var property = ResolveProperty(access.Type, segment);

            if (property is null || !property.CanRead)
                return null;

            access = Expression.Property(access, property);
        }

        return access;
    }

    /// <summary>
    /// Looks up a property by exact (case-insensitive) name first, then retries with
    /// underscores/hyphens/spaces stripped so snake_case / kebab-case / "Book Status"
    /// from clients still resolve to the CLR PascalCase property
    /// (e.g. "fine_lost" → "FineLost", "book-status" → "BookStatus").
    /// </summary>
    private static PropertyInfo? ResolveProperty(Type entityType, string name)
    {
        const BindingFlags flags = BindingFlags.Public | BindingFlags.Instance | BindingFlags.IgnoreCase;

        var direct = entityType.GetProperty(name, flags);
        if (direct is not null) return direct;

        var normalized = name.Replace("_", string.Empty)
                             .Replace("-", string.Empty)
                             .Replace(" ", string.Empty);

        if (normalized.Length == 0 || normalized.Equals(name, StringComparison.Ordinal))
            return null;

        return entityType.GetProperty(normalized, flags);
    }

    private static bool TryConvertValue(string raw, Type targetType, out object? converted)
    {
        converted = null;
        var underlying = Nullable.GetUnderlyingType(targetType) ?? targetType;

        try
        {
            if (underlying == typeof(string))
            {
                converted = raw;
            }
            else if (underlying.IsEnum)
            {
                if (!Enum.TryParse(underlying, raw, ignoreCase: true, out var enumVal))
                    return false;
                converted = enumVal;
            }
            else if (underlying == typeof(bool))
            {
                if (!bool.TryParse(raw, out var b)) return false;
                converted = b;
            }
            else if (underlying == typeof(Guid))
            {
                if (!Guid.TryParse(raw, out var g)) return false;
                converted = g;
            }
            else if (underlying == typeof(DateTime))
            {
                if (!DateTime.TryParse(raw, out var dt)) return false;

                // Npgsql refuses a non-UTC Kind against timestamptz, and a query-string date parses
                // as Unspecified. The DbContext value converter only reaches mapped properties.
                converted = dt.Kind switch
                {
                    DateTimeKind.Utc => dt,
                    DateTimeKind.Local => dt.ToUniversalTime(),
                    _ => DateTime.SpecifyKind(dt, DateTimeKind.Utc),
                };
            }
            else if (underlying == typeof(DateOnly))
            {
                if (!DateOnly.TryParse(raw, out var d)) return false;
                converted = d;
            }
            else
            {
                converted = Convert.ChangeType(raw, underlying, System.Globalization.CultureInfo.InvariantCulture);
            }
        }
        catch
        {
            return false;
        }

        return true;
    }

    /// <summary>
    /// Applies pagination (skip/take) and returns a PagedResult.
    /// Sorting should be applied by the handler before calling this method.
    /// </summary>
    public static async Task<PagedResult<TEntity>> ApplyPaginationAsync<TEntity, TResponse>(
        this IQueryable<TEntity> query,
        SearchQuery<TResponse> searchQuery,
        CancellationToken ct = default)
        where TEntity : class
    {
        var totalCount = await query.CountAsync(ct);

        var items = await query
            .Skip((searchQuery.Page - 1) * searchQuery.PageSize)
            .Take(searchQuery.PageSize)
            .AsNoTracking()
            .ToListAsync(ct);

        return new PagedResult<TEntity>
        {
            TotalCount = totalCount,
            Items = items,
            Page = searchQuery.Page,
            PageSize = searchQuery.PageSize,
        };
    }
}
