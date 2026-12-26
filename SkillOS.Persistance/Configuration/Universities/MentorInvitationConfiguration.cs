using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class MentorInvitationConfiguration : IEntityTypeConfiguration<MentorInvitation>
{
    public void Configure(EntityTypeBuilder<MentorInvitation> builder)
    {
        builder.Property(x => x.Email).IsRequired().HasMaxLength(255);
        builder.Property(x => x.FullName).HasMaxLength(250);

        builder.Property(x => x.InvitationTokenHash).IsRequired().HasMaxLength(255);
        builder.Property(x => x.InvitationTokenSalt).IsRequired().HasMaxLength(255);

        builder.Property(x => x.Status)
            .HasDefaultValue(InvitationStatus.Pending)
            .HasSentinel((InvitationStatus)0);

        builder.HasIndex(x => x.Email);
        builder.HasIndex(x => x.UniversityId);
        builder.HasIndex(x => x.CohortId);
        builder.HasIndex(x => x.CourseId);
        builder.HasIndex(x => x.Status);
        builder.HasIndex(x => x.InvitationTokenHash);
        builder.HasIndex(x => new { x.CohortId, x.Email });
        builder.HasIndex(x => new { x.CourseId, x.Email });

        builder.HasOne(x => x.Cohort)
            .WithMany(c => c.MentorInvitations)
            .HasForeignKey(x => x.CohortId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.University)
            .WithMany()
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
