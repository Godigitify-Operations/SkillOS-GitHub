using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Configuration.SkillPassport;

public class SkillPassportProficiencyConfiguration : IEntityTypeConfiguration<SkillPassportProficiency>
{
    public void Configure(EntityTypeBuilder<SkillPassportProficiency> builder)
    {
        builder.ToTable("tbl_skill_passport_proficiencies");

        builder.Property(x => x.DomainName).IsRequired().HasMaxLength(80);
        builder.Property(x => x.Percentage).IsRequired();

        builder.HasIndex(x => new { x.SkillPassportId, x.DomainName })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.SkillPassport)
            .WithMany(p => p.SkillProficiencies)
            .HasForeignKey(x => x.SkillPassportId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
