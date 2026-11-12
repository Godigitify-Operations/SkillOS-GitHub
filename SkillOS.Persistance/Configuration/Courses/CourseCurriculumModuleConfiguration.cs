using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseCurriculumModuleConfiguration : IEntityTypeConfiguration<CourseCurriculumModule>
{
    public void Configure(EntityTypeBuilder<CourseCurriculumModule> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.LessonCountSummary).HasMaxLength(100);

        builder.HasIndex(x => new { x.CourseId, x.OrderIndex });

        builder.HasOne(x => x.Course)
            .WithMany(c => c.Modules)
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

