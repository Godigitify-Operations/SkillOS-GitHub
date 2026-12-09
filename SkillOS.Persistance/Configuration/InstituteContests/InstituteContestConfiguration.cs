using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestConfiguration : IEntityTypeConfiguration<InstituteContest>
{
    public void Configure(EntityTypeBuilder<InstituteContest> builder)
    {
        builder.ToTable("tbl_institute_contests");

        builder.Property(x => x.Slug).IsRequired().HasMaxLength(120);
        builder.Property(x => x.Code).IsRequired().HasMaxLength(40);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Subtitle).HasMaxLength(250);
        builder.Property(x => x.SeriesName).HasMaxLength(120);
        builder.Property(x => x.Category).IsRequired().HasMaxLength(30);
        builder.Property(x => x.CompetencyTier).IsRequired().HasMaxLength(30);
        builder.Property(x => x.Scope).IsRequired().HasMaxLength(20);
        builder.Property(x => x.LinkedCourseLabel).HasMaxLength(200);
        builder.Property(x => x.Status).IsRequired().HasMaxLength(20);
        builder.Property(x => x.SessionType).IsRequired().HasMaxLength(60);
        builder.Property(x => x.ScoringStyle).IsRequired().HasMaxLength(30);
        builder.Property(x => x.ScoringModel).IsRequired().HasMaxLength(20);

        // Tenant-scoped uniqueness for slug and contest code among active (non-deleted) contests.
        builder.HasIndex(x => new { x.UniversityId, x.Slug })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(x => new { x.UniversityId, x.Code })
            .IsUnique()
            .HasFilter("is_deleted = false");

        // Global contests (university_id IS NULL) also enforce unique slug and code among active global contests.
        builder.HasIndex(x => x.Slug)
            .IsUnique()
            .HasDatabaseName("ix_tbl_institute_contests_global_slug")
            .HasFilter("is_deleted = false AND university_id IS NULL");

        builder.HasIndex(x => x.Code)
            .IsUnique()
            .HasDatabaseName("ix_tbl_institute_contests_global_code")
            .HasFilter("is_deleted = false AND university_id IS NULL");

        builder.HasIndex(x => new { x.UniversityId, x.Status, x.StartAtUtc })
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.University)
            .WithMany()
            .HasForeignKey(x => x.UniversityId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.ProgrammeCourse)
            .WithMany()
            .HasForeignKey(x => x.ProgrammeCourseId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
