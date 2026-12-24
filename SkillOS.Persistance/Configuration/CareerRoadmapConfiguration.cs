using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Catalog;

namespace SkillOS.Persistance.Configuration;

public class CareerRoadmapConfiguration : IEntityTypeConfiguration<CareerRoadmap>
{
    public void Configure(EntityTypeBuilder<CareerRoadmap> builder)
    {
        builder.Property(x => x.RoleTitle).IsRequired().HasMaxLength(150);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(150);
        builder.Property(x => x.Description).HasMaxLength(500);

        builder.HasIndex(x => x.RoleTitle);
        builder.HasIndex(x => x.TechRoleId);
        builder.HasIndex(x => x.IsDefault);

        builder.HasOne(x => x.TechRole)
            .WithMany()
            .HasForeignKey(x => x.TechRoleId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(x => x.Stages)
            .WithOne(x => x.CareerRoadmap)
            .HasForeignKey(x => x.CareerRoadmapId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class CareerRoadmapStageConfiguration : IEntityTypeConfiguration<CareerRoadmapStage>
{
    public void Configure(EntityTypeBuilder<CareerRoadmapStage> builder)
    {
        builder.Property(x => x.Name).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Description).HasMaxLength(300);
        builder.Property(x => x.SkillKeywords).HasMaxLength(300);
        builder.Property(x => x.SearchQuery).HasMaxLength(150);
        builder.Property(x => x.CtaHref).HasMaxLength(300);

        builder.HasIndex(x => new { x.CareerRoadmapId, x.Order });

        builder.HasOne(x => x.CourseDetail)
            .WithMany()
            .HasForeignKey(x => x.CourseDetailId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
