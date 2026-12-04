using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Configuration.SkillPassport;

public class SkillPassportAchievementConfiguration : IEntityTypeConfiguration<SkillPassportAchievement>
{
    public void Configure(EntityTypeBuilder<SkillPassportAchievement> builder)
    {
        builder.ToTable("tbl_skill_passport_achievements");

        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.Property(x => x.Category).IsRequired().HasMaxLength(60);

        builder.HasIndex(x => new { x.SkillPassportId, x.DisplayOrder });

        builder.HasOne(x => x.SkillPassport)
            .WithMany(p => p.Achievements)
            .HasForeignKey(x => x.SkillPassportId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
