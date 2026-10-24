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

        // Message is uncapped: for email it holds the rendered HTML.
        builder.Property(x => x.Data).HasColumnType("jsonb");

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            // Restrict, not Cascade. Delivery history is an audit trail, and deleting a user should
            // not silently erase the record of what was sent to them. Users are soft-deleted here
            // anyway, so this only fires on a hard delete — which is exactly when you want it to
            // fail loudly rather than take the evidence with it.
            .OnDelete(DeleteBehavior.Restrict);

        // The in-app inbox query: this user's rows, newest first. Composite and ordered, so it can
        // be answered from the index alone rather than by sorting a filtered scan.
        builder.HasIndex(x => new { x.UserId, x.Channel, x.CreatedAt })
            .IsDescending(false, false, true);

        // The unread badge. Partial, because unread rows are a small and shrinking fraction of the
        // table — a full index here would be mostly rows the query never wants.
        builder.HasIndex(x => new { x.UserId, x.IsRead })
            .HasFilter("is_read = false");

        // Reassembling one send across its channels.
        builder.HasIndex(x => x.GroupId);

        builder.HasIndex(x => x.Status);
        builder.HasIndex(x => x.CorrelationId);
    }
}
