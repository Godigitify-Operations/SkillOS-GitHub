using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class ProgrammeCourseConfiguration : IEntityTypeConfiguration<ProgrammeCourse>
{
    public void Configure(EntityTypeBuilder<ProgrammeCourse> builder)
    {
        builder.Property(x => x.CourseCode).IsRequired().HasMaxLength(50);
        builder.Property(x => x.CourseClassification).HasMaxLength(100);
        builder.Property(x => x.Credits).HasPrecision(4, 1);

        builder.HasIndex(x => new { x.ProgrammeId, x.Semester, x.CourseCode }).IsUnique()
            .HasFilter("cohort_id IS NULL AND is_deleted = false");
        builder.HasIndex(x => new { x.CohortId, x.Semester, x.CourseCode }).IsUnique()
            .HasFilter("cohort_id IS NOT NULL AND is_deleted = false");
        builder.HasIndex(x => new { x.CohortId, x.Semester, x.CourseId }).IsUnique()
            .HasFilter("cohort_id IS NOT NULL AND course_id IS NOT NULL AND is_deleted = false");
        builder.HasIndex(x => x.CourseId);
        builder.HasIndex(x => x.CohortId);

        builder.HasOne(x => x.Programme)
            .WithMany(p => p.ProgrammeCourses)
            .HasForeignKey(x => x.ProgrammeId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Cohort)
            .WithMany()
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.Course)
            .WithMany(c => c.ProgrammeCourses)
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

