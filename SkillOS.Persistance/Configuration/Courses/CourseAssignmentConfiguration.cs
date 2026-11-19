using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseAssignmentConfiguration : IEntityTypeConfiguration<CourseAssignment>
{
    public void Configure(EntityTypeBuilder<CourseAssignment> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.Description).HasMaxLength(2000);

        builder.Property(x => x.Visibility)
            .IsRequired()
            .HasDefaultValue(ContentVisibility.VisibleToStudents)
            .HasSentinel((ContentVisibility)0);

        builder.HasIndex(x => x.LessonId);

        builder.HasOne(x => x.Lesson)
            .WithMany(l => l.Assignments)
            .HasForeignKey(x => x.LessonId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

