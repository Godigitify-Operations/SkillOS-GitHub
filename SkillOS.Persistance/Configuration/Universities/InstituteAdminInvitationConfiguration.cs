using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class InstituteAdminInvitationConfiguration : IEntityTypeConfiguration<InstituteAdminInvitation>
{
    public void Configure(EntityTypeBuilder<InstituteAdminInvitation> builder)
    {
        builder.Property(x => x.Email).IsRequired().HasMaxLength(255);
        builder.Property(x => x.FullName).IsRequired().HasMaxLength(250);
        builder.Property(x => x.Phone).HasMaxLength(50);
        builder.Property(x => x.PersonalNote).HasMaxLength(1000);

        builder.Property(x => x.InvitationTokenHash).IsRequired().HasMaxLength(255);

        builder.Property(x => x.Status)
            .HasDefaultValue(InvitationStatus.Pending)
            .HasSentinel((InvitationStatus)0);

        builder.HasIndex(x => x.InvitationTokenHash).IsUnique();
        builder.HasIndex(x => x.Status);
        // One pending invitation per institute and address. Staging refreshes that row in place; this is
        // the backstop when two requests both miss it. The loser's unique violation becomes a 409 in
        // GlobalExceptionHandlingMiddleware. 1 = InvitationStatus.Pending.
        builder.HasIndex(x => new { x.UniversityId, x.Email })
            .IsUnique()
            .HasFilter("status = 1 AND is_deleted = false");

        builder.HasOne(x => x.University)
            .WithMany()
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
