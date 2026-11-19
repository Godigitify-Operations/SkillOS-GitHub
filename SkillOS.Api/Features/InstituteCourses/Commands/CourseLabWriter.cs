using Mapster;
using SkillOS.Domain.Base;
using SkillOS.Domain.Courses;
using SkillOS.Persistance;

namespace SkillOS.Api.Features.InstituteCourses.Commands;

/// <summary>
/// Applies a validated <see cref="CourseLabPayload"/> to a tracked lab through the Mapster configs in
/// <c>InstituteCourseMappingConfig</c>. Saves nothing — the handler commits once.
/// </summary>
internal static class CourseLabWriter
{
    public static void Apply(ApplicationDbContext db, CourseLab lab, CourseLabPayload payload)
    {
        payload.Adapt(lab);

        var now = DateTime.UtcNow;
        if (payload.StarterFiles is not null)
            Replace(db.LabStarterFiles, lab.StarterFiles, payload.StarterFiles, now, (row, order) => row.OrderIndex = order);
        if (payload.Attachments is not null)
            Replace(db.LabAttachments, lab.Attachments, payload.Attachments, now, (row, order) => row.OrderIndex = order);
        if (payload.TestCases is not null)
            Replace(db.LabTestCases, lab.TestCases, payload.TestCases, now, (row, order) => row.OrderIndex = order);
    }

    /// <summary>Swaps a child collection for the payload's rows, numbered in request order.</summary>
    private static void Replace<TEntity, TDto>(
        Microsoft.EntityFrameworkCore.DbSet<TEntity> set,
        ICollection<TEntity> current,
        IEnumerable<TDto> incoming,
        DateTime now,
        Action<TEntity, int> setOrder)
        where TEntity : BaseEntity
    {
        set.RemoveRange(current);
        current.Clear();

        var order = 1;
        foreach (var dto in incoming)
        {
            var row = dto.Adapt<TEntity>();
            setOrder(row, order++);
            row.CreatedAt = now;
            current.Add(row);
        }
    }
}
