using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class LabStarterFileConfiguration : IEntityTypeConfiguration<LabStarterFile>
{
    public void Configure(EntityTypeBuilder<LabStarterFile> builder)
    {
        builder.Property(x => x.FileName).IsRequired().HasMaxLength(255);

        builder.HasIndex(x => new { x.LabId, x.FileName })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.Lab)
            .WithMany(l => l.StarterFiles)
            .HasForeignKey(x => x.LabId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
