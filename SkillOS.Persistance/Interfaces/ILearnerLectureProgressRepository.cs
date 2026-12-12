using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Interfaces;

public interface ILearnerLectureProgressRepository : IBaseRepository<LearnerLectureProgress>
{
    Task<LearnerLectureProgress> UpsertProgressAsync(
        Guid learnerId,
        Guid? programmeCourseId,
        Guid lectureId,
        Guid userId,
        int clampedPositionSeconds,
        bool completed,
        DateTime now,
        CancellationToken ct = default);
}
