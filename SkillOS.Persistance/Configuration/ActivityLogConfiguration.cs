using SkillOS.Domain.Audit;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class ActivityLogConfiguration : IEntityTypeConfiguration<ActivityLog>
{
    public void Configure(EntityTypeBuilder<ActivityLog> builder)
    {
        builder.Property(x => x.EntityType).IsRequired().HasMaxLength(100);
        builder.Property(x => x.EntityName).HasMaxLength(300);
        builder.Property(x => x.IpAddress).HasMaxLength(50);
        builder.Property(x => x.Notes).HasMaxLength(1000);

        builder.Property(x => x.Changes)
            .HasColumnType("jsonb");

        builder.HasIndex(x => x.Module);
        builder.HasIndex(x => x.EntityId);
        builder.HasIndex(x => x.CreatedAt);
    }
}
