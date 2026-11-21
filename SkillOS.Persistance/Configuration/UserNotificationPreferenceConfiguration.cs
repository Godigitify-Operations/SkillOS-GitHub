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
            .OnDelete(DeleteBehavior.Cascade);

        // One row per user per scope. Raw SQL for NULLS NOT DISTINCT — otherwise any number of
        // account-wide (null TemplateKey) rows would be allowed.
        builder.HasIndex(x => new { x.UserId, x.TemplateKey })
            .IsUnique()
            .HasFilter("is_deleted = false")
            .AreNullsDistinct(false);
    }
}
