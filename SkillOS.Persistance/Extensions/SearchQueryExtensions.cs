using System.Collections.Concurrent;
using System.Linq.Expressions;
using System.Reflection;
using SkillOS.Domain.Base;
using SkillOS.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace SkillOS.Persistance.Extensions;

public static class SearchQueryExtensions
{
    /// <summary>
    /// Applies IncludeDeleted (ignores only the soft-delete filter) and the opt-in IsActive filter.
    /// Soft-delete itself is enforced by the DbContext's named query filter.
    /// </summary>
    public static IQueryable<TEntity> ApplyGlobalFilters<TEntity, TResponse>(
        this IQueryable<TEntity> query,
        SearchQuery<TResponse> searchQuery)
        where TEntity : class
    {
        if (searchQuery.IncludeDeleted && typeof(AuditableBase).IsAssignableFrom(typeof(TEntity)))
        {
            query = query.IgnoreQueryFilters(new[] { ApplicationDbContext.SoftDeleteQueryFilter });
        }

        if (searchQuery.IsActive.HasValue && typeof(BaseEntity).IsAssignableFrom(typeof(TEntity)))
        {
            var isActive = searchQuery.IsActive.Value;
            query = query.Where(e => EF.Property<bool>(e, "IsActive") == isActive);
        }

        return query;
    }

    private static readonly ConcurrentDictionary<Type, PropertyInfo[]> SearchableStringProps = new();
    private static readonly MethodInfo StringToLower =
        typeof(string).GetMethod(nameof(string.ToLower), Type.EmptyTypes)!;
    private static readonly MethodInfo StringContains =
        typeof(string).GetMethod(nameof(string.Contains), new[] { typeof(string) })!;
    private static readonly MethodInfo StringStartsWith =
        typeof(string).GetMethod(nameof(string.StartsWith), new[] { typeof(string) })!;
    private static readonly ConstantExpression NullString = Expression.Constant(null, typeof(string));

    /// <summary>
    /// Free-text search over every string property of the projected type — call after ProjectToType
    /// so computed fields match. Every whitespace token must appear in at least one field.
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
    /// Applies <see cref="SearchQuery{TResponse}.Filters"/> by reflection; unknown keys and unparseable
    /// values are skipped. Use <see cref="ApplyResponseFilters{TResponse}"/> for projected columns.
    /// </summary>
    public static IQueryable<TEntity> ApplyDynamicFilters<TEntity, TResponse>(
        this IQueryable<TEntity> query,
        SearchQuery<TResponse> searchQuery)
        where TEntity : class
        => query.ApplyFilters(searchQuery.Filters);

    /// <summary>
    /// Shared filter core, ANDing one predicate per key: strings Contains (case-insensitive),
    /// collections overlap (?x=1,7), several scalars IN, <c>from..to</c> inclusive range, a single
    /// number prefix-match, anything else equality. Dotted keys walk navigations. Strings are never
    /// split on commas.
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

            var propertyAccess = ResolvePath(parameter, kvp.Key);

            if (propertyAccess is null)
                continue;

            var propertyType = propertyAccess.Type;
            Expression body;

            if (propertyType != typeof(string) && TryGetElementType(propertyType, out var elementType))
            {
                // Npgsql compiles this to the && overlap operator, which a GIN index answers.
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
                var inList = BuildIn(propertyAccess, propertyType, Split(kvp.Value));
                if (inList is null)
                    continue;

                body = inList;
            }
            else if (propertyType == typeof(string))
            {
                var raw = kvp.Value.Trim().ToLower();
                var toLowerCall = Expression.Call(propertyAccess, StringToLower);
                var containsCall = Expression.Call(toLowerCall, StringContains, Expression.Constant(raw));
                var notNull = Expression.NotEqual(propertyAccess, NullString);
                body = Expression.AndAlso(notNull, containsCall);
            }
            else if (IsNumeric(propertyType))
            {
                // Prefix match: cast to text (Npgsql translates ToString()) and LIKE 'value%'.
                var raw = kvp.Value.Trim();
                var underlying = Nullable.GetUnderlyingType(propertyType);

                if (underlying is null)
                {
                    var toStringCall = Expression.Call(propertyAccess, propertyType.GetMethod(nameof(object.ToString), Type.EmptyTypes)!);
                    body = Expression.Call(toStringCall, StringStartsWith, Expression.Constant(raw));
                }
                else
                {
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

    private static readonly MethodInfo EnumerableAny = typeof(Enumerable)
        .GetMethods(BindingFlags.Public | BindingFlags.Static)
        .Single(m => m.Name == nameof(Enumerable.Any) && m.GetParameters().Length == 2);

    /// <summary>Covers both <c>?x=1&amp;x=7</c> and <c>?x=1,7</c>.</summary>
    private static string[] Split(string value)
        => value.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    /// <summary>Element type of a collection property; navigation collections are skipped.</summary>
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

    /// <summary>Null when any segment fails to convert, so a malformed filter is skipped whole.</summary>
    private static Expression? BuildOverlap(Expression propertyAccess, Type elementType, string[] raw)
    {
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
    /// Inclusive range, either end optional. Nulls are excluded, as in SQL — a column where null must
    /// survive needs its own filter.
    /// </summary>
    private static Expression? BuildRange(Expression propertyAccess, Type propertyType, string value)
    {
        var parts = value.Split(RangeSeparator, 2, StringSplitOptions.TrimEntries);
        if (parts.Length != 2)
            return null;

        var underlying = Nullable.GetUnderlyingType(propertyType);
        var isNullable = underlying is not null;
        var comparand = underlying ?? propertyType;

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

        if (body is null)
            return null;

        return isNullable
            ? Expression.AndAlso(Expression.Property(propertyAccess, "HasValue"), body)
            : body;
    }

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

    public static IQueryable<TEntity> ApplyDynamicSort<TEntity, TResponse>(
        this IQueryable<TEntity> query,
        SearchQuery<TResponse> searchQuery,
        string defaultSortBy = "CreatedAt",
        string defaultDirection = "desc")
        where TEntity : class
        => query.ApplySort(searchQuery.SortBy, searchQuery.SortDirection, defaultSortBy, defaultDirection);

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
    /// Search, filter and sort over a projected response query, so joined and computed columns
    /// work. The handler still calls <see cref="ApplyPaginationAsync"/>.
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

    /// <summary>Two hops at most, so a query string can't chain joins indefinitely.</summary>
    private const int MaxPathDepth = 2;

    /// <summary>Resolves a (possibly dotted) filter key to a member access; null when unknown.</summary>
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

    /// <summary>Case-insensitive lookup that also accepts snake_case, kebab-case and spaced names.</summary>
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

                // A query-string date parses as Unspecified, which Npgsql rejects for timestamptz.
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

    /// <summary>Skip/take into a PagedResult. Sort before calling.</summary>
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
