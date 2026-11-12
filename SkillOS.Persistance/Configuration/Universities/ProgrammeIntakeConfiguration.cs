using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class ProgrammeIntakeConfiguration : IEntityTypeConfiguration<ProgrammeIntake>
{
    public void Configure(EntityTypeBuilder<ProgrammeIntake> builder)
    {
        builder.Property(x => x.IntakeMonth)
            .HasDefaultValue(IntakeMonth.September)
            .HasSentinel((IntakeMonth)0);
        builder.Property(x => x.AcademicYear).IsRequired().HasMaxLength(50);

        builder.HasIndex(x => x.ProgrammeId);

        builder.HasOne(x => x.Programme)
            .WithMany(p => p.Intakes)
            .HasForeignKey(x => x.ProgrammeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

