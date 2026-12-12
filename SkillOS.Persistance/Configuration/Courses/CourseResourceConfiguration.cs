using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseResourceConfiguration : IEntityTypeConfiguration<CourseResource>
{
    public void Configure(EntityTypeBuilder<CourseResource> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.ResourceUrl).IsRequired().HasMaxLength(2000);

        builder.Property(x => x.ResourceType)
            .IsRequired()
            .HasDefaultValue(AttachmentType.File)
            .HasSentinel((AttachmentType)0);

        builder.HasIndex(x => x.LectureId);
        builder.HasOne(x => x.Course).WithMany().HasForeignKey(x => x.CourseId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Module).WithMany().HasForeignKey(x => x.ModuleId).OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Lecture)
            .WithMany(l => l.Resources)
            .HasForeignKey(x => x.LectureId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

