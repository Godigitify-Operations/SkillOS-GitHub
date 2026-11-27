using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseCurriculumLectureRepository : BaseRepository<CourseCurriculumLecture>, ICourseCurriculumLectureRepository
{
    public CourseCurriculumLectureRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }
}
