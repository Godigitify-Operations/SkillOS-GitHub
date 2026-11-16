using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseProjectConfiguration : IEntityTypeConfiguration<CourseProject>
{
    public void Configure(EntityTypeBuilder<CourseProject> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Description).IsRequired().HasMaxLength(1000);
        builder.Property(x => x.ThumbnailBlob).HasMaxLength(500);
        builder.Property(x => x.IconBlob).HasMaxLength(500);

        builder.Property(x => x.ToolsUsed)
            .HasColumnType("jsonb");

        builder.HasIndex(x => new { x.CourseId, x.OrderIndex });

        builder.HasOne(x => x.Course)
            .WithMany(c => c.Projects)
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

