using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.SkillPassport;

namespace SkillOS.Persistance.Configuration.SkillPassport;

public class SkillPassportPerformancePointConfiguration : IEntityTypeConfiguration<SkillPassportPerformancePoint>
{
    public void Configure(EntityTypeBuilder<SkillPassportPerformancePoint> builder)
    {
        builder.ToTable("tbl_skill_passport_performance_points", t =>
        {
            t.HasCheckConstraint("ck_tbl_skill_passport_performance_points_score_range", "score >= 0 AND score <= 100");
        });

        builder.Property(x => x.PeriodLabel).IsRequired().HasMaxLength(40);
        builder.Property(x => x.Score).IsRequired();

        builder.HasIndex(x => new { x.SkillPassportId, x.DisplayOrder });

        builder.HasOne(x => x.SkillPassport)
            .WithMany(p => p.PerformanceHistory)
            .HasForeignKey(x => x.SkillPassportId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
