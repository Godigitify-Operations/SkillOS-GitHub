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

    public async Task<SkillPassport?> GetWithSkillsByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await context.SkillPassports
            .AsNoTracking()
            .Include(p => p.Skills)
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
        var query = BuildFullQuery(trackChanges: false);
        return await query.FirstOrDefaultAsync(
            p => p.PublicHandle.ToLower() == normalized,
            cancellationToken);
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
                p => p.PublicHandle.ToLower() == normalized &&
                     (!excludePassportId.HasValue || p.Id != excludePassportId.Value),
                cancellationToken);
    }

    public async Task<SkillPassport> CreateOrGetExistingAsync(
        SkillPassport passport,
        CancellationToken cancellationToken = default)
    {
        try
        {
            await AddAsync(passport, cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Clear the failed graph from ChangeTracker so subsequent writes in the same scope succeed.
            context.ChangeTracker.Clear();
            var existing = await GetFullByUserIdAsync(passport.UserId, trackChanges: false, cancellationToken);
            if (existing != null)
            {
                return existing;
            }
            throw;
        }

        return (await GetFullByUserIdAsync(passport.UserId, trackChanges: false, cancellationToken))!;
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
            .Include(p => p.SkillProficiencies.OrderBy(sp => sp.DisplayOrder))
            .Include(p => p.Skills.OrderBy(s => s.DisplayOrder))
            .Include(p => p.PerformanceHistory.OrderBy(ph => ph.DisplayOrder))
            .Include(p => p.Achievements.OrderBy(a => a.DisplayOrder))
            .AsSplitQuery();

        return trackChanges ? query : query.AsNoTracking();
    }
}
