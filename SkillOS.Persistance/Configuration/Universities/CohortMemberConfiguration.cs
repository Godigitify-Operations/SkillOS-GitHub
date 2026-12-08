using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class CohortMemberConfiguration : IEntityTypeConfiguration<CohortMember>
{
    public void Configure(EntityTypeBuilder<CohortMember> builder)
    {
        builder.Property(x => x.LeftReason).HasMaxLength(500);

        builder.Property(x => x.Status)
            .HasDefaultValue(CohortMemberStatus.Active)
            .HasSentinel((CohortMemberStatus)0);

        builder.Property(x => x.EnrollmentSource)
            .HasDefaultValue(CohortEnrollmentSource.AdminAdded)
            .HasSentinel((CohortEnrollmentSource)0);

        builder.HasIndex(x => x.CohortId);
        builder.HasIndex(x => x.LearnerId);
        builder.HasIndex(x => x.Status);

        builder.HasIndex(x => new { x.CohortId, x.LearnerId })
            .IsUnique()
            .HasFilter("status = 1 AND is_deleted = false");

        builder.HasOne(x => x.Cohort)
            .WithMany(c => c.Members)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Learner)
            .WithMany()
            .HasForeignKey(x => x.LearnerId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.TransferredToCohort)
            .WithMany()
            .HasForeignKey(x => x.TransferredToCohortId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
