using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Configuration.SkillPassport;

public class SkillPassportProficiencyConfiguration : IEntityTypeConfiguration<SkillPassportProficiency>
{
    public void Configure(EntityTypeBuilder<SkillPassportProficiency> builder)
    {
        builder.ToTable("tbl_skill_passport_proficiencies", t =>
        {
            t.HasCheckConstraint("ck_tbl_skill_passport_proficiencies_percentage_range", "percentage >= 0 AND percentage <= 100");
        });

        builder.Property(x => x.DomainName).IsRequired().HasMaxLength(80);
        builder.Property(x => x.Percentage).IsRequired();

        // Case-insensitive uniqueness on (skill_passport_id, lower(domain_name)) is enforced
        // via functional unique index ix_tbl_skill_passport_proficiencies_passport_domain_lower.
        builder.HasIndex(x => new { x.SkillPassportId, x.DisplayOrder });

        builder.HasOne(x => x.SkillPassport)
            .WithMany(p => p.SkillProficiencies)
            .HasForeignKey(x => x.SkillPassportId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
