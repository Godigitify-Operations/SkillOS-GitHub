using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Courses;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Persistance.Implementations;

public class CourseLabRepository : BaseRepository<CourseLab>, ICourseLabRepository
{
    public CourseLabRepository(ApplicationDbContext context, UserContext userContext) : base(context, userContext)
    {
    }

    public async Task<CourseLab?> GetTrackedLabWithDetailsAsync(Guid labId, string normalizedSlug, CancellationToken ct = default)
    {
        return await context.CourseLabs
            .Include(l => l.StarterFiles)
            .Include(l => l.Attachments)
            .Include(l => l.TestCases)
            .FirstOrDefaultAsync(
                l => l.Id == labId && l.Module!.Course!.Slug.ToLower() == normalizedSlug,
                ct);
    }

    public async Task UpdateLabWithChildrenAsync(
        CourseLab lab,
        List<LabStarterFile>? starterFiles,
        List<LabAttachment>? attachments,
        List<LabTestCase>? testCases,
        CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;

        if (starterFiles is not null)
        {
            context.LabStarterFiles.RemoveRange(lab.StarterFiles);
            lab.StarterFiles.Clear();
            var order = 1;
            foreach (var f in starterFiles)
            {
                f.LabId = lab.Id;
                f.OrderIndex = order++;
                f.CreatedAt = now;
                lab.StarterFiles.Add(f);
            }
        }

        if (attachments is not null)
        {
            context.LabAttachments.RemoveRange(lab.Attachments);
            lab.Attachments.Clear();
            var order = 1;
            foreach (var a in attachments)
            {
                a.LabId = lab.Id;
                a.OrderIndex = order++;
                a.CreatedAt = now;
                lab.Attachments.Add(a);
            }
        }

        if (testCases is not null)
        {
            context.LabTestCases.RemoveRange(lab.TestCases);
            lab.TestCases.Clear();
            var order = 1;
            foreach (var t in testCases)
            {
                t.LabId = lab.Id;
                t.OrderIndex = order++;
                t.CreatedAt = now;
                lab.TestCases.Add(t);
            }
        }

        lab.UpdatedAt = now;
        await context.SaveChangesAsync(ct);
    }
}
