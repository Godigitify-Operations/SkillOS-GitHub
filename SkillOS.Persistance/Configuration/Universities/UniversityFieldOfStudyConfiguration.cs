using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class UniversityFieldOfStudyConfiguration : IEntityTypeConfiguration<UniversityFieldOfStudy>
{
    public void Configure(EntityTypeBuilder<UniversityFieldOfStudy> builder)
    {
        builder.HasIndex(x => new { x.UniversityId, x.FieldOfStudyId })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.University)
            .WithMany(u => u.UniversityFieldsOfStudy)
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.FieldOfStudy)
            .WithMany(f => f.UniversityFieldsOfStudy)
            .HasForeignKey(x => x.FieldOfStudyId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
