using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseCurriculumLessonConfiguration : IEntityTypeConfiguration<CourseCurriculumLesson>
{
    public void Configure(EntityTypeBuilder<CourseCurriculumLesson> builder)
    {
        builder.Property(x => x.LessonNumber).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.DurationFormatted).IsRequired().HasMaxLength(50);
        builder.Property(x => x.VideoBlob).HasMaxLength(500);

        builder.HasIndex(x => new { x.ModuleId, x.OrderIndex });

        builder.HasOne(x => x.Module)
            .WithMany(m => m.Lessons)
            .HasForeignKey(x => x.ModuleId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

