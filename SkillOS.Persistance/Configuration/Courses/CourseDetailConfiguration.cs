using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseDetailConfiguration : IEntityTypeConfiguration<CourseDetail>
{
    public void Configure(EntityTypeBuilder<CourseDetail> builder)
    {
        builder.ToTable(t =>
        {
            t.HasCheckConstraint("ck_tbl_courses_detail_slug_lowercase", "slug = lower(slug)");
        });

        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.Slug).IsRequired().HasMaxLength(200);
        builder.Property(x => x.CourseCode).HasMaxLength(50);
        builder.Property(x => x.Subtitle).IsRequired().HasMaxLength(1000);
        builder.Property(x => x.BadgeText).HasMaxLength(100);
        builder.Property(x => x.Language)
            .IsRequired()
            .HasDefaultValue(CourseLanguage.English)
            .HasSentinel((CourseLanguage)0);

        builder.Property(x => x.BasePrice).HasPrecision(10, 2);
        builder.Property(x => x.DiscountedPrice).HasPrecision(10, 2);
        builder.Property(x => x.AverageRating).HasPrecision(3, 2);

        builder.Property(x => x.ThumbnailBlob).HasMaxLength(500);
        builder.Property(x => x.PreviewVideoBlob).HasMaxLength(500);
        builder.Property(x => x.PreviewVideoDuration).HasMaxLength(50);

        builder.Property(x => x.RelatedTopics)
            .HasColumnType("jsonb");

        builder.HasIndex(x => x.Slug).IsUnique().HasFilter("is_deleted = false");
        builder.HasIndex(x => x.CourseCode).IsUnique().HasFilter("course_code IS NOT NULL AND is_deleted = false");
        builder.HasIndex(x => x.Category);

        builder.HasOne(x => x.Instructor)
            .WithMany(i => i.Courses)
            .HasForeignKey(x => x.InstructorId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

