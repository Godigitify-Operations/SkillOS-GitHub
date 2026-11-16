using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseHighlightConfiguration : IEntityTypeConfiguration<CourseHighlight>
{
    public void Configure(EntityTypeBuilder<CourseHighlight> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Description).IsRequired().HasMaxLength(1000);
        builder.Property(x => x.IconBlob).HasMaxLength(500);

        builder.HasIndex(x => new { x.CourseId, x.Type, x.OrderIndex });

        builder.HasOne(x => x.Course)
            .WithMany(c => c.Highlights)
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

