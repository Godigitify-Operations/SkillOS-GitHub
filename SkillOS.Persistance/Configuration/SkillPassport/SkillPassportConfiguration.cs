using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Configuration.SkillPassport;

public class SkillPassportConfiguration : IEntityTypeConfiguration<Domain.SkillPassport.SkillPassport>
{
    public void Configure(EntityTypeBuilder<Domain.SkillPassport.SkillPassport> builder)
    {
        builder.ToTable("tbl_skill_passports", t =>
        {
            t.HasCheckConstraint("ck_tbl_skill_passports_public_handle_lowercase", "public_handle = lower(public_handle)");
        });

        builder.Property(x => x.PublicHandle).IsRequired().HasMaxLength(80);
        builder.Property(x => x.TitleBadge).IsRequired().HasMaxLength(120);
        builder.Property(x => x.MonthlyGrowthPercent).HasPrecision(6, 2);

        builder.HasIndex(x => x.UserId).IsUnique().HasFilter("is_deleted = false");
        builder.HasIndex(x => x.LearnerId).IsUnique().HasFilter("is_deleted = false");
        builder.HasIndex(x => x.PublicHandle).IsUnique().HasFilter("is_deleted = false");

        builder.HasOne(x => x.Learner)
            .WithMany()
            .HasForeignKey(x => x.LearnerId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
