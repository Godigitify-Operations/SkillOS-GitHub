using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Interfaces;

public interface ICourseDetailRepository : IBaseRepository<CourseDetail>
{
    Task IncrementTotalLearnersAsync(Guid courseId, CancellationToken ct = default);
}
