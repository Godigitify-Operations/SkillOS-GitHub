using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;

namespace SkillOS.Persistance.Configuration.Submissions;

public class LearnerSubmissionConfiguration : IEntityTypeConfiguration<LearnerSubmission>
{
    public void Configure(EntityTypeBuilder<LearnerSubmission> builder)
    {
        builder.ToTable("tbl_learner_submissions", t => t.HasCheckConstraint(
            "ck_learner_submissions_work_item",
            "(course_lab_id IS NOT NULL AND course_assignment_id IS NULL AND work_item_type = 1) OR (course_lab_id IS NULL AND course_assignment_id IS NOT NULL AND work_item_type = 2)"
        ));

        builder.Property(x => x.Status)
            .IsRequired()
            .HasDefaultValue(LearnerSubmissionStatus.Submitted)
            .HasSentinel((LearnerSubmissionStatus)0);

        builder.Property(x => x.Score).HasPrecision(10, 2);
        builder.Property(x => x.FeedbackText).HasMaxLength(10000);
        builder.Property(x => x.ReviewVersion)
            .IsConcurrencyToken()
            .HasDefaultValue(1L);

        builder.HasIndex(x => new { x.LearnerId, x.ProgrammeCourseId, x.CourseLabId })
            .IsUnique()
            .HasFilter("course_lab_id IS NOT NULL AND is_deleted = false");

        builder.HasIndex(x => new { x.LearnerId, x.CourseLabId })
            .IsUnique()
            .HasFilter("programme_course_id IS NULL AND course_lab_id IS NOT NULL AND is_deleted = false");

        builder.HasIndex(x => new { x.LearnerId, x.ProgrammeCourseId, x.CourseAssignmentId })
            .IsUnique()
            .HasFilter("course_assignment_id IS NOT NULL AND is_deleted = false");

        builder.HasIndex(x => new { x.LearnerId, x.CourseAssignmentId })
            .IsUnique()
            .HasFilter("programme_course_id IS NULL AND course_assignment_id IS NOT NULL AND is_deleted = false");

        builder.HasIndex(x => new { x.ProgrammeCourseId, x.Status });

        builder.HasOne(x => x.Learner)
            .WithMany()
            .HasForeignKey(x => x.LearnerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.ProgrammeCourse)
            .WithMany()
            .HasForeignKey(x => x.ProgrammeCourseId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.CourseLab)
            .WithMany()
            .HasForeignKey(x => x.CourseLabId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.CourseAssignment)
            .WithMany()
            .HasForeignKey(x => x.CourseAssignmentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.GradedByUser)
            .WithMany()
            .HasForeignKey(x => x.GradedByUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.ReviewedAttempt)
            .WithMany()
            .HasForeignKey(x => x.ReviewedAttemptId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class LearnerSubmissionAttemptConfiguration : IEntityTypeConfiguration<LearnerSubmissionAttempt>
{
    public void Configure(EntityTypeBuilder<LearnerSubmissionAttempt> builder)
    {
        builder.ToTable("tbl_learner_submission_attempts");

        builder.Property(x => x.FileBlobKey).HasMaxLength(500);
        builder.Property(x => x.FileName).HasMaxLength(260);
        builder.Property(x => x.ContentType).HasMaxLength(150);
        builder.Property(x => x.ExternalUrl).HasMaxLength(2000);
        builder.Property(x => x.Language).HasMaxLength(50);
        builder.Property(x => x.AutoScore).HasPrecision(10, 2);

        builder.HasIndex(x => new { x.SubmissionId, x.AttemptNumber })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(x => x.SubmissionId)
            .IsUnique()
            .HasFilter("is_counted_for_grade = true AND is_deleted = false");

        builder.HasOne(x => x.Submission)
            .WithMany(s => s.Attempts)
            .HasForeignKey(x => x.SubmissionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class LearnerSubmissionReviewConfiguration : IEntityTypeConfiguration<LearnerSubmissionReview>
{
    public void Configure(EntityTypeBuilder<LearnerSubmissionReview> builder)
    {
        builder.ToTable("tbl_learner_submission_reviews");

        builder.Property(x => x.Score).HasPrecision(10, 2);
        builder.Property(x => x.FeedbackText).HasMaxLength(10000);

        builder.HasIndex(x => new { x.SubmissionId, x.ReviewedAt });

        builder.HasOne(x => x.Submission)
            .WithMany(s => s.Reviews)
            .HasForeignKey(x => x.SubmissionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Attempt)
            .WithMany()
            .HasForeignKey(x => x.AttemptId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.ActorUser)
            .WithMany()
            .HasForeignKey(x => x.ActorUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
