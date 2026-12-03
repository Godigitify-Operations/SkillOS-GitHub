using Microsoft.EntityFrameworkCore;
using Npgsql;
using SkillOS.Domain.Common;
using SkillOS.Domain.SkillPassport;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class SkillPassportRepository : BaseRepository<SkillPassport>, ISkillPassportRepository
{
    public SkillPassportRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext)
    {
    }

    public async Task<SkillPassport?> GetByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await context.SkillPassports
            .FirstOrDefaultAsync(p => p.UserId == userId, cancellationToken);
    }

    public async Task<SkillPassport?> GetFullByUserIdAsync(
        Guid userId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = BuildFullQuery(trackChanges);
        return await query.FirstOrDefaultAsync(p => p.UserId == userId, cancellationToken);
    }

    public async Task<SkillPassport?> GetPublicByHandleAsync(
        string handle,
        CancellationToken cancellationToken = default)
    {
        var normalized = handle.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(normalized))
        {
            return null;
        }

        // Pre-check visibility & active status with a lightweight indexed lookup before running the 10-table split query.
        var visibility = await context.SkillPassports
            .AsNoTracking()
            .Where(p => p.PublicHandle == normalized && p.IsActive && p.User != null && p.User.IsActive)
            .Select(p => new { p.Id, p.IsPublic })
            .FirstOrDefaultAsync(cancellationToken);

        if (visibility == null || !visibility.IsPublic)
        {
            return null;
        }

        return await BuildFullQuery(trackChanges: false)
            .FirstOrDefaultAsync(p => p.Id == visibility.Id, cancellationToken);
    }

    public async Task<bool> HandleExistsAsync(
        string handle,
        Guid? excludePassportId = null,
        CancellationToken cancellationToken = default)
    {
        var normalized = handle.Trim().ToLowerInvariant();
        return await context.SkillPassports
            .AsNoTracking()
            .AnyAsync(
                p => p.PublicHandle == normalized &&
                     (!excludePassportId.HasValue || p.Id != excludePassportId.Value),
                cancellationToken);
    }

    public async Task<(SkillPassport? Passport, bool HandleConflict)> TryCreateOrGetExistingAsync(
        SkillPassport passport,
        CancellationToken cancellationToken = default)
    {
        try
        {
            await AddAsync(passport, cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } pgEx)
        {
            DetachPassportGraph(passport);
            passport.ClearDomainEvents();

            var existing = await GetFullByUserIdAsync(passport.UserId, trackChanges: false, cancellationToken);
            if (existing != null)
            {
                return (existing, false);
            }

            if (pgEx.ConstraintName?.Contains("public_handle", StringComparison.OrdinalIgnoreCase) == true)
            {
                return (null, true);
            }

            throw;
        }

        return (await GetFullByUserIdAsync(passport.UserId, trackChanges: false, cancellationToken), false);
    }

    public async Task<bool> TryUpdateAsync(SkillPassport passport, CancellationToken cancellationToken = default)
    {
        try
        {
            await UpdateAsync(passport, cancellationToken);
            return true;
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } pgEx)
        {
            if (pgEx.ConstraintName?.Contains("public_handle", StringComparison.OrdinalIgnoreCase) == true)
            {
                context.Entry(passport).State = EntityState.Detached;
                passport.ClearDomainEvents();
                return false;
            }

            throw;
        }
    }

    private void DetachPassportGraph(SkillPassport passport)
    {
        context.Entry(passport).State = EntityState.Detached;
        foreach (var skill in passport.Skills)
            context.Entry(skill).State = EntityState.Detached;
        foreach (var proficiency in passport.SkillProficiencies)
            context.Entry(proficiency).State = EntityState.Detached;
        foreach (var badge in passport.EarnedBadges)
            context.Entry(badge).State = EntityState.Detached;
        foreach (var point in passport.PerformanceHistory)
            context.Entry(point).State = EntityState.Detached;
        foreach (var achievement in passport.Achievements)
            context.Entry(achievement).State = EntityState.Detached;
    }

    private IQueryable<SkillPassport> BuildFullQuery(bool trackChanges)
    {
        IQueryable<SkillPassport> query = context.SkillPassports
            .Include(p => p.User)
            .Include(p => p.Learner!)
                .ThenInclude(l => l.Course)
            .Include(p => p.Learner!)
                .ThenInclude(l => l.Institution)
            .Include(p => p.Learner!)
                .ThenInclude(l => l.University)
            .Include(p => p.Learner!)
                .ThenInclude(l => l.TargetRole)
            .Include(p => p.EarnedBadges.Where(lb => lb.IsActive && lb.IsVisibleOnPassport))
                .ThenInclude(lb => lb.BadgeDefinition)
            .Include(p => p.SkillProficiencies.Where(sp => sp.IsActive).OrderBy(sp => sp.DisplayOrder))
            .Include(p => p.Skills.Where(s => s.IsActive).OrderBy(s => s.DisplayOrder))
            .Include(p => p.PerformanceHistory.Where(ph => ph.IsActive).OrderBy(ph => ph.DisplayOrder))
            .Include(p => p.Achievements.Where(a => a.IsActive).OrderBy(a => a.DisplayOrder))
            .AsSplitQuery();

        return trackChanges ? query : query.AsNoTracking();
    }
}
