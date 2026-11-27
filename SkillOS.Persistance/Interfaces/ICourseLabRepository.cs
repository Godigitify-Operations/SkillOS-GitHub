using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Interfaces;

public interface ICourseLabRepository : IBaseRepository<CourseLab>
{
    Task<CourseLab?> GetTrackedLabWithDetailsAsync(Guid labId, string normalizedSlug, CancellationToken ct = default);
    Task UpdateLabWithChildrenAsync(
        CourseLab lab,
        List<LabStarterFile>? starterFiles,
        List<LabAttachment>? attachments,
        List<LabTestCase>? testCases,
        CancellationToken ct = default);
}
