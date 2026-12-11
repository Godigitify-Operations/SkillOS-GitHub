using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseAnnouncementRepository : BaseRepository<CourseAnnouncement>, ICourseAnnouncementRepository
{
    public CourseAnnouncementRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }

    public Task<CourseAnnouncement?> GetTrackedByIdForProgrammeCourseAsync(Guid id, Guid programmeCourseId, CancellationToken ct = default)
    {
        return context.CourseAnnouncements.FirstOrDefaultAsync(x => x.Id == id && x.ProgrammeCourseId == programmeCourseId, ct);
    }
}
