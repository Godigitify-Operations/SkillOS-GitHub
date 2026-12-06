using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestIntegrityAlertConfiguration : IEntityTypeConfiguration<InstituteContestIntegrityAlert>
{
    public void Configure(EntityTypeBuilder<InstituteContestIntegrityAlert> builder)
    {
        builder.ToTable("tbl_institute_contest_integrity_alerts");

        builder.Property(x => x.StudentNameSnapshot).IsRequired().HasMaxLength(160);
        builder.Property(x => x.RollNumberSnapshot).IsRequired().HasMaxLength(60);
        builder.Property(x => x.Severity).IsRequired().HasMaxLength(20);
        builder.Property(x => x.Signal).IsRequired().HasMaxLength(120);
        builder.Property(x => x.Detail).IsRequired().HasMaxLength(500);

        builder.HasIndex(x => new { x.ContestId, x.IsResolved, x.DetectedAtUtc });

        builder.HasOne(x => x.Contest)
            .WithMany(c => c.IntegrityAlerts)
            .HasForeignKey(x => x.ContestId)
            .HasConstraintName("fk_contest_integrity_alerts_contest")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Participant)
            .WithMany(p => p.IntegrityAlerts)
            .HasForeignKey(x => x.ParticipantId)
            .HasConstraintName("fk_contest_integrity_alerts_participant")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
