using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Catalog;

namespace SkillOS.Persistance.Configuration;

public class SkillCatalogItemConfiguration : IEntityTypeConfiguration<SkillCatalogItem>
{
    public void Configure(EntityTypeBuilder<SkillCatalogItem> builder)
    {
        builder.ToTable("tbl_skill_catalog");

        builder.Property(x => x.Name).IsRequired().HasMaxLength(80);
        builder.Property(x => x.Category).IsRequired();
        builder.Property(x => x.IconKey).HasMaxLength(60);
        builder.Property(x => x.Aliases).HasMaxLength(500);
        builder.Property(x => x.RelatedRoles).HasMaxLength(500);
        builder.Property(x => x.RejectionReason).HasMaxLength(300);

        builder.HasOne(x => x.CanonicalSkill)
            .WithMany()
            .HasForeignKey(x => x.CanonicalSkillId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<SkillOS.Domain.User.User>()
            .WithMany()
            .HasForeignKey(x => x.SubmittedByUserId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne<SkillOS.Domain.User.User>()
            .WithMany()
            .HasForeignKey(x => x.ApprovedByUserId)
            .OnDelete(DeleteBehavior.SetNull);

        // Case-insensitive uniqueness is enforced via functional unique index ix_tbl_skill_catalog_name_lower (lower(name))
        builder.HasIndex(x => x.Category);
        builder.HasIndex(x => new { x.Status, x.PopularityScore });
        builder.HasIndex(x => x.CanonicalSkillId);
        builder.HasIndex(x => x.SubmittedByUserId);
        builder.HasIndex(x => x.ApprovedByUserId);

        builder.HasData(SkillCatalogSeedData.Items);
    }
}
