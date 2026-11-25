using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class CohortConfiguration : IEntityTypeConfiguration<Cohort>
{
    public void Configure(EntityTypeBuilder<Cohort> builder)
    {
        builder.Property(x => x.Name).IsRequired().HasMaxLength(150);
        builder.Property(x => x.Code).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Description).HasMaxLength(500);

        builder.HasIndex(x => x.UniversityId);
        builder.HasIndex(x => new { x.UniversityId, x.Code }).IsUnique();

        builder.HasOne(x => x.University)
            .WithMany()
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Programme)
            .WithMany()
            .HasForeignKey(x => x.ProgrammeId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(x => x.Invitations)
            .WithOne(x => x.Cohort)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
