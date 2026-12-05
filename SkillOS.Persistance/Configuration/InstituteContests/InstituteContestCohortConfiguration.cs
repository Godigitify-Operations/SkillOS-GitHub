using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestCohortConfiguration : IEntityTypeConfiguration<InstituteContestCohort>
{
    public void Configure(EntityTypeBuilder<InstituteContestCohort> builder)
    {
        builder.ToTable("tbl_institute_contest_cohorts");

        builder.Property(x => x.CohortNameSnapshot).IsRequired().HasMaxLength(160);

        builder.HasIndex(x => new { x.ContestId, x.CohortId })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.Contest)
            .WithMany(c => c.Cohorts)
            .HasForeignKey(x => x.ContestId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Cohort)
            .WithMany()
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
