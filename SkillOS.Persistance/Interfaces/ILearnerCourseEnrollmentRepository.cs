using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Interfaces;

public interface ILearnerCourseEnrollmentRepository : IBaseRepository<LearnerCourseEnrollment>
{
    Task AcquireEnrollmentLockAsync(Guid learnerId, Guid courseId, CancellationToken ct = default);
}
