using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class StudentInvitationConfiguration : IEntityTypeConfiguration<StudentInvitation>
{
    public void Configure(EntityTypeBuilder<StudentInvitation> builder)
    {
        builder.Property(x => x.Email).IsRequired().HasMaxLength(255);
        builder.Property(x => x.FullName).HasMaxLength(250);
        builder.Property(x => x.RollNumber).HasMaxLength(100);
        builder.Property(x => x.BatchName).HasMaxLength(150);

        builder.Property(x => x.InvitationTokenHash).IsRequired().HasMaxLength(255);
        builder.Property(x => x.InvitationTokenSalt).IsRequired().HasMaxLength(255);

        builder.Property(x => x.Status)
            .HasDefaultValue(InvitationStatus.Pending)
            .HasSentinel((InvitationStatus)0);

        builder.HasIndex(x => x.Email);
        builder.HasIndex(x => x.UniversityId);
        builder.HasIndex(x => x.CohortId);
        builder.HasIndex(x => x.Status);
        builder.HasIndex(x => x.InvitationTokenHash);
        builder.HasIndex(x => new { x.UniversityId, x.Email });

        builder.HasOne(x => x.Cohort)
            .WithMany(x => x.Invitations)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.University)
            .WithMany()
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Programme)
            .WithMany()
            .HasForeignKey(x => x.ProgrammeId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
