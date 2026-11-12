using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseReviewConfiguration : IEntityTypeConfiguration<CourseReview>
{
    public void Configure(EntityTypeBuilder<CourseReview> builder)
    {
        builder.Property(x => x.AuthorName).IsRequired().HasMaxLength(200);
        builder.Property(x => x.AuthorSubtitle).IsRequired().HasMaxLength(200);
        builder.Property(x => x.AuthorAvatarBlob).HasMaxLength(500);
        builder.Property(x => x.Comment).IsRequired().HasMaxLength(2000);

        builder.HasIndex(x => x.CourseId);

        builder.HasOne(x => x.Course)
            .WithMany(c => c.Reviews)
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

