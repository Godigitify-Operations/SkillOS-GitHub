using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestParticipantConfiguration : IEntityTypeConfiguration<InstituteContestParticipant>
{
    public void Configure(EntityTypeBuilder<InstituteContestParticipant> builder)
    {
        builder.ToTable("tbl_institute_contest_participants");

        builder.Property(x => x.StudentNameSnapshot).IsRequired().HasMaxLength(160);
        builder.Property(x => x.InitialsSnapshot).IsRequired().HasMaxLength(10);
        builder.Property(x => x.RollNumberSnapshot).IsRequired().HasMaxLength(60);
        builder.Property(x => x.SectionSnapshot).HasMaxLength(80);
        builder.Property(x => x.IntegrityNote).HasMaxLength(200);
        builder.Property(x => x.State).HasDefaultValue(ContestParticipantState.Active);
        builder.Property(x => x.CancellationReason).HasMaxLength(300);
        builder.Property(x => x.DraftsJson).HasColumnType("text");
        builder.Property<uint>("Version").IsRowVersion();

        builder.HasIndex(x => new { x.ContestId, x.UserId })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.Contest)
            .WithMany(c => c.Participants)
            .HasForeignKey(x => x.ContestId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
