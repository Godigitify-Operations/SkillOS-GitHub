using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Catalog;

namespace SkillOS.Persistance.Configuration;

public class BadgeDefinitionConfiguration : IEntityTypeConfiguration<BadgeDefinition>
{
    public void Configure(EntityTypeBuilder<BadgeDefinition> builder)
    {
        builder.ToTable("tbl_badge_definitions");

        builder.Property(x => x.Key).IsRequired().HasMaxLength(80);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(160);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.Property(x => x.Issuer).IsRequired().HasMaxLength(120);
        builder.Property(x => x.Category).IsRequired().HasMaxLength(60);
        builder.Property(x => x.BadgeKey).IsRequired().HasMaxLength(40);
        builder.Property(x => x.ColorTheme).IsRequired().HasMaxLength(40);
        builder.Property(x => x.RuleJson).HasColumnType("jsonb");

        builder.HasIndex(x => x.Key)
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(x => new { x.Type, x.DisplayOrder });
    }
}
