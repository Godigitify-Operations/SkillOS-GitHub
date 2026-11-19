using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Courses;

namespace SkillOS.Persistance.Configuration.Courses;

public class LabTestCaseConfiguration : IEntityTypeConfiguration<LabTestCase>
{
    public void Configure(EntityTypeBuilder<LabTestCase> builder)
    {
        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.ExpectedOutput).IsRequired();
        builder.Property(x => x.PointsWeight).HasDefaultValue(10);
        builder.Property(x => x.IsHidden).HasDefaultValue(false);

        builder.HasIndex(x => new { x.LabId, x.OrderIndex });

        builder.HasOne(x => x.Lab)
            .WithMany(l => l.TestCases)
            .HasForeignKey(x => x.LabId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
