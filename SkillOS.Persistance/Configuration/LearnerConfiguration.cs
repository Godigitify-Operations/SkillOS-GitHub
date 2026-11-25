using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class LearnerConfiguration : IEntityTypeConfiguration<Learner>
{
    public void Configure(EntityTypeBuilder<Learner> builder)
    {
        builder.Property(x => x.FirstName).HasMaxLength(100);
        builder.Property(x => x.LastName).HasMaxLength(100);
        builder.Property(x => x.FullName).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Location).HasMaxLength(200);
        builder.Property(x => x.TermsAcceptedAt);
        builder.Property(x => x.TermsVersion).HasMaxLength(50);

        builder.Property(x => x.EducationStage).HasMaxLength(100);
        builder.Property(x => x.CustomEducationStage).HasMaxLength(100);
        builder.Property(x => x.CustomCourse).HasMaxLength(250);
        builder.Property(x => x.CustomInstitution).HasMaxLength(250);
        builder.Property(x => x.CustomRole).HasMaxLength(200);
        builder.Property(x => x.TargetRoles).HasColumnType("jsonb").IsRequired(false);
        builder.Property(x => x.LearningLanguage).HasMaxLength(100);
        builder.Property(x => x.Skills).HasColumnType("jsonb").IsRequired(false);
        builder.Property(x => x.AssessmentStatus).HasMaxLength(50);
        builder.Property(x => x.OnboardingCompletedAt);

        builder.HasOne(x => x.Course)
            .WithMany()
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.Institution)
            .WithMany()
            .HasForeignKey(x => x.InstitutionId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.University)
            .WithMany()
            .HasForeignKey(x => x.UniversityId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(x => x.Cohort)
            .WithMany(c => c.Learners)
            .HasForeignKey(x => x.CohortId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(x => x.UniversityId);
        builder.HasIndex(x => x.CohortId);

        builder.HasOne(x => x.TargetRole)
            .WithMany()
            .HasForeignKey(x => x.TargetRoleId)
            .OnDelete(DeleteBehavior.SetNull);

        // One-to-one: EF derives the UNIQUE on user_id from HasForeignKey, so no separate HasIndex.
        builder.HasOne(x => x.User)
            .WithOne(u => u.Learner)
            .HasForeignKey<Learner>(x => x.UserId)
            // Cascade: a profile is part of the account (users are normally soft-deleted).
            .OnDelete(DeleteBehavior.Cascade);
    }
}
