using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class ProgrammeConfiguration : IEntityTypeConfiguration<Programme>
{
    public void Configure(EntityTypeBuilder<Programme> builder)
    {
        builder.Property(x => x.Name).IsRequired().HasMaxLength(250);
        builder.Property(x => x.Code).HasMaxLength(50);
        builder.Property(x => x.Slug).IsRequired().HasMaxLength(250);
        builder.Property(x => x.EducationLevel).IsRequired();
        builder.Property(x => x.DurationYears).HasPrecision(3, 1);
        builder.Property(x => x.ProgramMode)
            .HasDefaultValue(ProgrammeMode.FullTime)
            .HasSentinel((ProgrammeMode)0);
        builder.Property(x => x.TuitionFee).HasPrecision(14, 2);
        builder.Property(x => x.Currency)
            .HasDefaultValue(Currency.Inr)
            .HasSentinel((Currency)0);
        builder.Property(x => x.EligibilityCriteria).HasMaxLength(2000);
        builder.Property(x => x.DegreeAwarded).HasMaxLength(150);
        builder.Property(x => x.Status)
            .HasDefaultValue(ProgrammeStatus.Active)
            .HasSentinel((ProgrammeStatus)0);

        builder.HasIndex(x => x.UniversityId);
        builder.HasIndex(x => new { x.UniversityId, x.Slug }).IsUnique().HasFilter("is_deleted = false");
        builder.HasIndex(x => x.EducationLevel);
        builder.HasIndex(x => x.FieldOfStudyId);
        builder.HasIndex(x => x.ProgramMode);
        builder.HasIndex(x => x.Status);

        builder.HasOne(x => x.University)
            .WithMany(u => u.Programmes)
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.FieldOfStudy)
            .WithMany(f => f.Programmes)
            .HasForeignKey(x => x.FieldOfStudyId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
