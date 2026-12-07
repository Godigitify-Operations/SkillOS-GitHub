using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseAssignmentConfiguration : IEntityTypeConfiguration<CourseAssignment>
{
    public void Configure(EntityTypeBuilder<CourseAssignment> builder)
    {
        builder.Property(x => x.AssignmentCode).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.Description).HasMaxLength(2000);

        builder.Property(x => x.Visibility)
            .IsRequired()
            .HasDefaultValue(ContentVisibility.VisibleToStudents)
            .HasSentinel((ContentVisibility)0);

        builder.HasIndex(x => x.ModuleId);
        builder.HasIndex(x => x.LectureId);
        builder.HasIndex(x => x.AssignmentCode).IsUnique().HasFilter("is_deleted = false");

        builder.HasOne(x => x.Module)
            .WithMany(m => m.Assignments)
            .HasForeignKey(x => x.ModuleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Lecture)
            .WithMany(l => l.Assignments)
            .HasForeignKey(x => x.LectureId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

