using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Configuration.SkillPassport;

public class SkillPassportSkillConfiguration : IEntityTypeConfiguration<SkillPassportSkill>
{
    public void Configure(EntityTypeBuilder<SkillPassportSkill> builder)
    {
        builder.ToTable("tbl_skill_passport_skills");

        builder.Property(x => x.Category).IsRequired();
        builder.Property(x => x.SkillName).IsRequired().HasMaxLength(80);
        builder.Property(x => x.IconKey).HasMaxLength(60);
        builder.Property(x => x.Source).IsRequired().HasMaxLength(40);
        builder.Property(x => x.IsVerified).HasDefaultValue(false);

        // Case-insensitive uniqueness on (skill_passport_id, category, lower(skill_name)) is enforced
        // via functional unique index ix_tbl_skill_passport_skills_passport_cat_name_lower.
        builder.HasIndex(x => new { x.SkillPassportId, x.DisplayOrder });

        builder.HasOne(x => x.SkillPassport)
            .WithMany(p => p.Skills)
            .HasForeignKey(x => x.SkillPassportId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
