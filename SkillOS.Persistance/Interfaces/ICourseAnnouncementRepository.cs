using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Interfaces;

public interface ICourseAnnouncementRepository : IBaseRepository<CourseAnnouncement>
{
    Task<CourseAnnouncement?> GetTrackedByIdForProgrammeCourseAsync(Guid id, Guid programmeCourseId, CancellationToken ct = default);
}
