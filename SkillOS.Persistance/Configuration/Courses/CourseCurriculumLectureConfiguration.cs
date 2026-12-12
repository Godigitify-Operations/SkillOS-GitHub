using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseCurriculumLectureConfiguration : IEntityTypeConfiguration<CourseCurriculumLecture>
{
    public void Configure(EntityTypeBuilder<CourseCurriculumLecture> builder)
    {
        builder.ToTable("tbl_course_curriculum_lectures");

        builder.Property(x => x.LectureNumber).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.DurationFormatted).IsRequired().HasMaxLength(50);
        builder.Property(x => x.VideoBlob).HasMaxLength(500);

        builder.ToTable(t => t.HasCheckConstraint("ck_lecture_duration", "duration_seconds IS NULL OR duration_seconds > 0"));

        builder.HasIndex(x => new { x.ModuleId, x.OrderIndex });

        builder.HasOne(x => x.Module)
            .WithMany(m => m.Lectures)
            .HasForeignKey(x => x.ModuleId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
