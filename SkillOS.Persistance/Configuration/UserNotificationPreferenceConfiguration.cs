using SkillOS.Domain.Notification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class UserNotificationPreferenceConfiguration : IEntityTypeConfiguration<UserNotificationPreference>
{
    public void Configure(EntityTypeBuilder<UserNotificationPreference> builder)
    {
        builder.Property(x => x.TemplateKey).HasMaxLength(100);

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            // Cascade here, unlike NotificationLog. A preference is a setting, not a record of
            // something that happened, so it has no value once its owner is gone.
            .OnDelete(DeleteBehavior.Cascade);

        // One row per user per scope. Without this, two rows for the same template disagree and the
        // resolver silently picks whichever the database returned first — a bug that shows up as
        // "my notification settings don't stick", intermittently.
        //
        // Postgres treats NULLs as distinct in a unique index, so this alone would allow any number
        // of account-wide rows (TemplateKey null). NULLS NOT DISTINCT closes that, and is the reason
        // this is raw SQL rather than a plain HasIndex.
        builder.HasIndex(x => new { x.UserId, x.TemplateKey })
            .IsUnique()
            .HasFilter("is_deleted = false")
            .AreNullsDistinct(false);
    }
}
