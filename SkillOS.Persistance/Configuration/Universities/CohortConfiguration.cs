using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;

namespace SkillOS.Persistance.Configuration.Universities;

public class CohortConfiguration : IEntityTypeConfiguration<Cohort>
{
    public void Configure(EntityTypeBuilder<Cohort> builder)
    {
        builder.Property(x => x.Name).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Code).IsRequired().HasMaxLength(50);
        builder.Property(x => x.Description).HasMaxLength(2000);
        builder.Property(x => x.Timezone).IsRequired().HasMaxLength(64).HasDefaultValue("Asia/Kolkata");
        builder.Property(x => x.Department).HasMaxLength(100);
        builder.Property(x => x.Section).HasMaxLength(50);
        builder.Property(x => x.Semesters)
            .HasColumnType("integer[]")
            .HasDefaultValueSql("'{}'::integer[]")
            .IsRequired();
        builder.Property(x => x.Slug).HasMaxLength(200);
        builder.Property(x => x.Price).HasPrecision(18, 2);
        builder.Property(x => x.Currency).HasMaxLength(10).HasDefaultValue("INR");
        builder.Property(x => x.RefundPolicy).HasMaxLength(2000);
        builder.Property(x => x.LiveSessionLink).HasMaxLength(500);
        builder.Property(x => x.CommunityLink).HasMaxLength(500);

        builder.Property(x => x.CohortType)
            .HasDefaultValue(CohortType.University)
            .HasSentinel((CohortType)0);

        builder.Property(x => x.DeliveryMode)
            .HasDefaultValue(CohortDeliveryMode.Online)
            .HasSentinel((CohortDeliveryMode)0);

        builder.Property(x => x.Visibility)
            .HasDefaultValue(CohortVisibility.Private)
            .HasSentinel((CohortVisibility)0);

        builder.Property(x => x.Status)
            .HasDefaultValue(CohortStatus.Draft)
            .HasSentinel((CohortStatus)0);

        builder.HasIndex(x => x.UniversityId);
        builder.HasIndex(x => x.CohortType);
        builder.HasIndex(x => x.Status);
        builder.HasIndex(x => x.CourseId);

        builder.HasIndex(x => new { x.UniversityId, x.Code })
            .IsUnique()
            .HasFilter("university_id IS NOT NULL AND is_deleted = false");

        builder.HasIndex(x => x.Code)
            .IsUnique()
            .HasDatabaseName("IX_tbl_cohorts_public_code")
            .HasFilter("university_id IS NULL AND is_deleted = false");

        builder.HasIndex(x => x.Slug)
            .IsUnique()
            .HasFilter("slug IS NOT NULL AND is_deleted = false");

        builder.HasOne(x => x.University)
            .WithMany()
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Programme)
            .WithMany()
            .HasForeignKey(x => x.ProgrammeId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.Course)
            .WithMany()
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.LeadInstructor)
            .WithMany()
            .HasForeignKey(x => x.LeadInstructorId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(x => x.Invitations)
            .WithOne(x => x.Cohort)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasMany(x => x.Members)
            .WithOne(x => x.Cohort)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
