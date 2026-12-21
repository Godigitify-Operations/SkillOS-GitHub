using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseLabConfiguration : IEntityTypeConfiguration<CourseLab>
{
    public void Configure(EntityTypeBuilder<CourseLab> builder)
    {
        builder.ToTable("tbl_course_labs", t => t.HasCheckConstraint(
            "ck_course_labs_schedule",
            "available_until IS NULL OR available_from IS NULL OR available_until > available_from"
        ));

        builder.Property(x => x.LabCode).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.ShortDescription).HasMaxLength(500);
        builder.Property(x => x.LabContent).IsRequired();

        builder.Property(x => x.Category)
            .IsRequired()
            .HasDefaultValue(LabCategory.Guided)
            .HasSentinel((LabCategory)0);

        builder.Property(x => x.SubmissionType)
            .IsRequired()
            .HasDefaultValue(LabSubmissionType.Code)
            .HasSentinel((LabSubmissionType)0);

        builder.Property(x => x.RuntimeLanguage)
            .IsRequired(false);

        builder.Property(x => x.Visibility)
            .IsRequired()
            .HasDefaultValue(ContentVisibility.VisibleToStudents)
            .HasSentinel((ContentVisibility)0);

        builder.Property(x => x.TotalPoints).HasDefaultValue(100);
        builder.Property(x => x.PassPoints).HasDefaultValue(70);
        builder.Property(x => x.RunnerTemplateOverrides)
            .HasColumnName("runner_templates")
            .HasColumnType("jsonb");
        builder.Property(x => x.FunctionSignature)
            .HasColumnName("function_signature")
            .HasColumnType("jsonb");

        builder.Ignore(x => x.IsScheduled);
        builder.Ignore(x => x.HasStarterCode);

        // LabCode unique ignores soft-deleted rows.
        builder.HasIndex(x => x.ModuleId);
        builder.HasIndex(x => x.LectureId);
        builder.HasIndex(x => x.LabCode).IsUnique().HasFilter("is_deleted = false");
        builder.HasIndex(x => new { x.ModuleId, x.OrderIndex });

        builder.HasOne(x => x.Module)
            .WithMany(m => m.Labs)
            .HasForeignKey(x => x.ModuleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Lecture)
            .WithMany(l => l.Labs)
            .HasForeignKey(x => x.LectureId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
