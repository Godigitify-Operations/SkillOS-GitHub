using SkillOS.Domain.Notification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class NotificationLogConfiguration : IEntityTypeConfiguration<NotificationLog>
{
    public void Configure(EntityTypeBuilder<NotificationLog> builder)
    {
        builder.Property(x => x.TemplateKey).HasMaxLength(100);
        builder.Property(x => x.Title).HasMaxLength(300);
        builder.Property(x => x.ExternalMessageId).HasMaxLength(200);
        builder.Property(x => x.ErrorCode).HasMaxLength(100);
        builder.Property(x => x.ErrorMessage).HasMaxLength(2000);
        builder.Property(x => x.CorrelationId).HasMaxLength(100);

        builder.Property(x => x.Data).HasColumnType("jsonb");

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            // Restrict: delivery history is an audit trail; a hard delete of the user should fail.
            .OnDelete(DeleteBehavior.Restrict);

        // In-app inbox: this user's rows, newest first.
        builder.HasIndex(x => new { x.UserId, x.Channel, x.CreatedAt })
            .IsDescending(false, false, true);

        // Unread badge. Partial — unread rows are a small fraction of the table.
        builder.HasIndex(x => new { x.UserId, x.IsRead })
            .HasFilter("is_read = false");

        builder.HasIndex(x => x.GroupId);

        builder.HasIndex(x => x.Status);
        builder.HasIndex(x => x.CorrelationId);
    }
}
