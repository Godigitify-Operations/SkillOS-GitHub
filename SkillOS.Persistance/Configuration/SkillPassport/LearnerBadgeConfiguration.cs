using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Configuration.SkillPassport;

public class LearnerBadgeConfiguration : IEntityTypeConfiguration<LearnerBadge>
{
    public void Configure(EntityTypeBuilder<LearnerBadge> builder)
    {
        builder.ToTable("tbl_learner_badges");

        builder.Property(x => x.AwardKey).IsRequired().HasMaxLength(80).HasDefaultValue("once");
        builder.Property(x => x.PeriodKey).HasMaxLength(40);
        builder.Property(x => x.CustomTitle).HasMaxLength(160);
        builder.Property(x => x.CustomIssuer).HasMaxLength(120);
        builder.Property(x => x.CredentialId).HasMaxLength(64);
        builder.Property(x => x.CredentialUrl).HasMaxLength(500);
        builder.Property(x => x.IsVisibleOnPassport).HasDefaultValue(true);

        builder.HasIndex(x => new { x.SkillPassportId, x.BadgeDefinitionId, x.AwardKey })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(x => x.CredentialId)
            .IsUnique()
            .HasFilter("credential_id IS NOT NULL AND is_deleted = false");

        builder.HasIndex(x => new { x.SkillPassportId, x.DisplayOrder, x.EarnedAt });

        builder.HasOne(x => x.SkillPassport)
            .WithMany(p => p.EarnedBadges)
            .HasForeignKey(x => x.SkillPassportId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.BadgeDefinition)
            .WithMany()
            .HasForeignKey(x => x.BadgeDefinitionId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
