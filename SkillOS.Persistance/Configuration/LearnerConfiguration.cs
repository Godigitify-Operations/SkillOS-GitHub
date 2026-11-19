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

        builder.HasOne(x => x.TargetRole)
            .WithMany()
            .HasForeignKey(x => x.TargetRoleId)
            .OnDelete(DeleteBehavior.SetNull);

        // One-to-one, which is what puts the UNIQUE on user_id — declaring it here and not as a
        // separate HasIndex, because EF derives it from HasForeignKey on a WithOne and a second
        // declaration is just a duplicate index in the migration. Uniqueness matters more than it
        // looks: two profiles for one account resolve differently depending on row order, and show
        // up as "my name keeps changing back".
        builder.HasOne(x => x.User)
            .WithOne(u => u.Learner)
            .HasForeignKey<Learner>(x => x.UserId)
            // Cascade, unlike NotificationLog's Restrict. A profile is not an audit trail — it is
            // part of the account, and an account hard-deleted without it is a row that describes
            // nobody. Users are soft-deleted in normal operation, so this only fires on a genuine
            // hard delete.
            .OnDelete(DeleteBehavior.Cascade);
    }
}
