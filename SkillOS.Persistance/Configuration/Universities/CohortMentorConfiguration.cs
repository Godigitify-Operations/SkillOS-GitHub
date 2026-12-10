using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class CohortMentorConfiguration : IEntityTypeConfiguration<CohortMentor>
{
    public void Configure(EntityTypeBuilder<CohortMentor> builder)
    {
        builder.HasIndex(x => x.CohortId);
        builder.HasIndex(x => x.InstructorId);

        builder.HasIndex(x => new { x.CohortId, x.InstructorId })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.Cohort)
            .WithMany(c => c.CohortMentors)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Instructor)
            .WithMany()
            .HasForeignKey(x => x.InstructorId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
