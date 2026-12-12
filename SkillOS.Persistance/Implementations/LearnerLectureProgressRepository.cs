using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LearnerLectureProgressRepository : BaseRepository<LearnerLectureProgress>, ILearnerLectureProgressRepository
{
    public LearnerLectureProgressRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }

    public async Task<LearnerLectureProgress> UpsertProgressAsync(
        Guid learnerId,
        Guid? programmeCourseId,
        Guid lectureId,
        Guid userId,
        int clampedPositionSeconds,
        bool completed,
        DateTime now,
        CancellationToken ct = default)
    {
        await using var tx = await context.Database.BeginTransactionAsync(ct);
        // Serialize upserts across API instances; concurrent first heartbeats must not create duplicates.
        var key = $"lecture-progress:{learnerId}:{programmeCourseId?.ToString() ?? "self"}:{lectureId}";
        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtextextended({key}, 0))", ct);

        var progress = await context.LearnerLectureProgress.IgnoreQueryFilters().FirstOrDefaultAsync(
            x => x.LearnerId == learnerId && x.ProgrammeCourseId == programmeCourseId && x.LectureId == lectureId, ct);

        if (progress == null)
        {
            progress = new LearnerLectureProgress
            {
                Id = Guid.CreateVersion7(),
                LearnerId = learnerId,
                ProgrammeCourseId = programmeCourseId,
                LectureId = lectureId,
                StartedAt = now,
                CreatedBy = userId,
            };
            context.Add(progress);
        }

        progress.IsDeleted = false;
        progress.IsActive = true;
        progress.LastPositionSeconds = clampedPositionSeconds;
        progress.FurthestPositionSeconds = Math.Max(progress.FurthestPositionSeconds, clampedPositionSeconds);
        progress.LastAccessedAt = now;
        progress.UpdatedAt = now;
        progress.UpdatedBy = userId;
        if (completed)
        {
            progress.Status = LectureProgressStatus.Completed;
            progress.CompletedAt ??= now;
        }

        await context.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return progress;
    }
}
