using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseDetailRepository : BaseRepository<CourseDetail>, ICourseDetailRepository
{
    public CourseDetailRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }

    public Task IncrementTotalLearnersAsync(Guid courseId, CancellationToken ct = default)
    {
        return context.CourseDetails
            .Where(c => c.Id == courseId)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.TotalLearners, c => c.TotalLearners + 1), ct);
    }
}
