using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class LearnerCourseEnrollmentRepository : BaseRepository<LearnerCourseEnrollment>, ILearnerCourseEnrollmentRepository
{
    public LearnerCourseEnrollmentRepository(ApplicationDbContext context, UserContext userContext)
        : base(context, userContext)
    {
    }

    public async Task AcquireEnrollmentLockAsync(Guid learnerId, Guid courseId, CancellationToken ct = default)
    {
        // Serialize concurrent enroll calls for the same learner+course inside the caller's transaction.
        var key = $"course-enrollment:{learnerId}:{courseId}";
        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtextextended({key}, 0))", ct);
    }
}
