using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class CourseCareerOutcomeConfiguration : IEntityTypeConfiguration<CourseCareerOutcome>
{
    public void Configure(EntityTypeBuilder<CourseCareerOutcome> builder)
    {
        builder.Property(x => x.RoleTitle).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.Property(x => x.AverageSalary).HasMaxLength(100);

        builder.HasIndex(x => new { x.CourseId, x.OrderIndex });

        builder.HasOne(x => x.Course)
            .WithMany(c => c.CareerOutcomes)
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

