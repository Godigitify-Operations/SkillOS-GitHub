using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class InstructorConfiguration : IEntityTypeConfiguration<Instructor>
{
    public void Configure(EntityTypeBuilder<Instructor> builder)
    {
        builder.Property(x => x.Name).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(300);
        builder.Property(x => x.Bio).IsRequired().HasMaxLength(2000);
        builder.Property(x => x.AvatarBlob).HasMaxLength(500);
        builder.Property(x => x.ExperienceYears).HasMaxLength(50);
        builder.Property(x => x.TotalCourses).HasMaxLength(50);
        builder.Property(x => x.TotalLearners).HasMaxLength(50);

        builder.HasIndex(x => x.UserId);
        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

