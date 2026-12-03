using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class SkillCatalogRepository : BaseRepository<SkillCatalogItem>, ISkillCatalogRepository
{
    private static readonly char[] RoleSeparators = [' ', '/', '(', ')', ',', '&', '-'];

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

        var excludedLowerList = excludeSkillNames
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        var dbQuery = context.SkillCatalogItems
            .AsNoTracking()
            .Where(s => s.IsActive && s.Status == SkillCatalogStatus.Approved);

        if (excludedLowerList.Count > 0)
        {
            dbQuery = dbQuery.Where(s => !excludedLowerList.Contains(s.Name.ToLower()));
        }

        if (category.HasValue)
        {
            dbQuery = dbQuery.Where(s => s.Category == category.Value);
        }

        if (!string.IsNullOrEmpty(q))
        {
            var matchingCategories = SkillCategoryExtensions.MatchBySearchText(q);
            var likePattern = $"%{EscapeLikePattern(q)}%";
            dbQuery = matchingCategories.Count > 0
                ? dbQuery.Where(s =>
                    EF.Functions.ILike(s.Name, likePattern, "\\") ||
                    (s.Aliases != null && EF.Functions.ILike(s.Aliases, likePattern, "\\")) ||
                    matchingCategories.Contains(s.Category))
                : dbQuery.Where(s =>
                    EF.Functions.ILike(s.Name, likePattern, "\\") ||
                    (s.Aliases != null && EF.Functions.ILike(s.Aliases, likePattern, "\\")));

            return await dbQuery
                .OrderByDescending(s => s.Name.ToLower().StartsWith(q))
                .ThenByDescending(s => s.PopularityScore)
                .ThenBy(s => s.DisplayOrder)
                .Take(boundedLimit)
                .ToListAsync(cancellationToken);
        }

        var roleTokens = targetRoles
            .SelectMany(r => r.Split(RoleSeparators, StringSplitOptions.RemoveEmptyEntries))
            .Select(t => t.Trim())
            .Where(t => t.Length >= 2)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (roleTokens.Count == 0)
        {
            return await dbQuery
                .OrderByDescending(s => s.PopularityScore)
                .ThenBy(s => s.DisplayOrder)
                .Take(boundedLimit)
                .ToListAsync(cancellationToken);
        }

        var rolePredicate = BuildAnyRelatedRoleLikePredicate(roleTokens);
        var roleCandidates = await dbQuery
            .Where(rolePredicate)
            .OrderByDescending(s => s.PopularityScore)
            .ThenBy(s => s.DisplayOrder)
            .Take(boundedLimit * 3)
            .ToListAsync(cancellationToken);

        var popularCandidates = await dbQuery
            .OrderByDescending(s => s.PopularityScore)
            .ThenBy(s => s.DisplayOrder)
            .Take(boundedLimit)
            .ToListAsync(cancellationToken);

        return roleCandidates
            .Concat(popularCandidates)
            .DistinctBy(s => s.Id)
            .OrderByDescending(s => ScoreRoleRelevance(s.RelatedRoles, roleTokens))
            .ThenByDescending(s => s.PopularityScore)
            .ThenBy(s => s.DisplayOrder)
            .Take(boundedLimit)
            .ToList();
    }

    public async Task<List<SkillCatalogItem>> GetLookupItemsByNamesOrAliasesAsync(
        IReadOnlyCollection<string> rawNames,
        CancellationToken cancellationToken = default)
    {
        var lowerNames = rawNames
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        if (lowerNames.Count == 0)
        {
            return [];
        }

        // Load exact-name matches across ALL statuses and IsActive flags (global filter excludes IsDeleted only)
        // so Rejected / inactive items are visible and never cause duplicate-key collisions.
        var matchedByName = await context.SkillCatalogItems
            .AsNoTracking()
            .Include(s => s.CanonicalSkill)
            .Where(s => lowerNames.Contains(s.Name.ToLower()))
            .ToListAsync(cancellationToken);

        var foundLowerSet = new HashSet<string>(
            matchedByName.Select(s => s.Name.Trim().ToLowerInvariant()));

        var unresolvedTokens = lowerNames
            .Where(n => !foundLowerSet.Contains(n))
            .ToList();

        if (unresolvedTokens.Count == 0)
        {
            return matchedByName;
        }

        var aliasPredicate = BuildAnyAliasLikePredicate(unresolvedTokens);
        var aliasCandidates = await context.SkillCatalogItems
            .AsNoTracking()
            .Where(s => s.IsActive && s.Status == SkillCatalogStatus.Approved && s.Aliases != null)
            .Where(aliasPredicate)
            .ToListAsync(cancellationToken);

        return matchedByName
            .Concat(aliasCandidates)
            .DistinctBy(s => s.Id)
            .ToList();
    }

    public async Task<int> CountPendingBySubmittedUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await context.SkillCatalogItems
            .AsNoTracking()
            .CountAsync(
                s => s.SubmittedByUserId == userId && s.Status == SkillCatalogStatus.Pending && s.IsActive,
                cancellationToken);
    }

    public async Task EnsurePendingItemsIdempotentAsync(
        IReadOnlyCollection<SkillCatalogItem> pendingItems,
        CancellationToken cancellationToken = default)
    {
        if (pendingItems.Count == 0)
        {
            return;
        }

        // Caller stages subsequent SkillPassportSkill/Learner changes after this step,
        // so rolling back a savepoint on 23505 never discards other pending writes.
        var transaction = context.Database.CurrentTransaction;
        var index = 0;

        foreach (var item in pendingItems)
        {
            var savepoint = $"sp_pending_skill_{index++}";
            if (transaction != null)
            {
                await transaction.CreateSavepointAsync(savepoint, cancellationToken);
            }

            try
            {
                SetAuditFields(item, isUpdate: false);
                context.SkillCatalogItems.Add(item);
                await context.SaveChangesAsync(cancellationToken);

                if (transaction != null)
                {
                    await transaction.ReleaseSavepointAsync(savepoint, cancellationToken);
                }
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                context.Entry(item).State = EntityState.Detached;
                item.ClearDomainEvents();

                if (transaction != null)
                {
                    await transaction.RollbackToSavepointAsync(savepoint, cancellationToken);
                }
            }
        }
    }

    public async Task UpdateUsageCountsAndAutoPromoteAsync(
        IReadOnlyCollection<SkillCatalogItem> trackableItems,
        IReadOnlyDictionary<string, int> usageCounts,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        foreach (var item in trackableItems)
        {
            // Skip Rejected, inactive, or already-Approved seeded skills to avoid row lock contention
            // and audit-log floods on popular curated skills.
            if (!item.IsActive ||
                item.Status == SkillCatalogStatus.Rejected ||
                (item.Source == SkillCatalogSource.Seed && item.Status == SkillCatalogStatus.Approved))
            {
                continue;
            }

            var newCount = usageCounts.TryGetValue(item.Name.ToLowerInvariant(), out var count) ? count : 0;
            var shouldPromote = item.Status == SkillCatalogStatus.Pending &&
                                newCount >= SkillCatalogItem.AutoPromotionThreshold;

            if (item.DistinctUserCount == newCount && !shouldPromote)
            {
                continue;
            }

            if (shouldPromote)
            {
                await context.SkillCatalogItems
                    .Where(s => s.Id == item.Id && s.IsActive && s.Status == SkillCatalogStatus.Pending)
                    .ExecuteUpdateAsync(setters => setters
                        .SetProperty(s => s.DistinctUserCount, newCount)
                        .SetProperty(s => s.Status, SkillCatalogStatus.Approved)
                        .SetProperty(s => s.ApprovedAt, item.ApprovedAt ?? utcNow)
                        .SetProperty(s => s.PopularityScore, Math.Max(item.PopularityScore, 40))
                        .SetProperty(s => s.UpdatedAt, utcNow),
                        cancellationToken);
            }
            else
            {
                await context.SkillCatalogItems
                    .Where(s => s.Id == item.Id &&
                                s.IsActive &&
                                s.Status != SkillCatalogStatus.Rejected &&
                                s.DistinctUserCount != newCount)
                    .ExecuteUpdateAsync(setters => setters
                        .SetProperty(s => s.DistinctUserCount, newCount)
                        .SetProperty(s => s.UpdatedAt, utcNow),
                        cancellationToken);
            }
        }
    }

    private static int ScoreRoleRelevance(string? relatedRoles, List<string> roleTokens)
    {
        if (string.IsNullOrWhiteSpace(relatedRoles) || roleTokens.Count == 0)
            return 0;

        var skillRoleTokens = new HashSet<string>(
            relatedRoles.Split(RoleSeparators, StringSplitOptions.RemoveEmptyEntries),
            StringComparer.OrdinalIgnoreCase);

        var score = 0;
        foreach (var token in roleTokens)
        {
            if (skillRoleTokens.Contains(token))
            {
                score++;
            }
        }
        return score;
    }

    private static Expression<Func<SkillCatalogItem, bool>> BuildAnyRelatedRoleLikePredicate(IReadOnlyList<string> tokens)
    {
        var param = Expression.Parameter(typeof(SkillCatalogItem), "s");
        var prop = Expression.Property(param, nameof(SkillCatalogItem.RelatedRoles));
        return BuildAnyILikeOrPredicate(param, prop, tokens);
    }

    private static Expression<Func<SkillCatalogItem, bool>> BuildAnyAliasLikePredicate(IReadOnlyList<string> tokens)
    {
        var param = Expression.Parameter(typeof(SkillCatalogItem), "s");
        var prop = Expression.Property(param, nameof(SkillCatalogItem.Aliases));
        return BuildAnyILikeOrPredicate(param, prop, tokens);
    }

    private static Expression<Func<SkillCatalogItem, bool>> BuildAnyILikeOrPredicate(
        ParameterExpression param,
        MemberExpression prop,
        IReadOnlyList<string> tokens)
    {
        var ilikeMethod = typeof(NpgsqlDbFunctionsExtensions).GetMethod(
            nameof(NpgsqlDbFunctionsExtensions.ILike),
            [typeof(DbFunctions), typeof(string), typeof(string), typeof(string)])!;
        var efFunctions = Expression.Constant(EF.Functions);
        var escapeChar = Expression.Constant("\\");

        Expression? body = null;
        foreach (var token in tokens)
        {
            var pattern = Expression.Constant($"%{EscapeLikePattern(token)}%");
            var call = Expression.Call(ilikeMethod, efFunctions, prop, pattern, escapeChar);
            body = body == null ? call : Expression.OrElse(body, call);
        }

        body ??= Expression.Constant(false);
        return Expression.Lambda<Func<SkillCatalogItem, bool>>(body, param);
    }

    private static string EscapeLikePattern(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
}
