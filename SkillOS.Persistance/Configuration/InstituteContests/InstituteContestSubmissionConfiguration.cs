using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestSubmissionConfiguration : IEntityTypeConfiguration<InstituteContestSubmission>
{
    public void Configure(EntityTypeBuilder<InstituteContestSubmission> builder)
    {
        builder.ToTable("tbl_institute_contest_submissions");

        builder.Property(x => x.ProblemCodeSnapshot).IsRequired().HasMaxLength(20);
        builder.Property(x => x.ProblemTitleSnapshot).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Language).IsRequired().HasMaxLength(40);
        builder.Property(x => x.SourceCode).IsRequired().HasColumnType("text");
        builder.Property(x => x.Verdict).IsRequired().HasMaxLength(40);

        builder.HasIndex(x => new { x.ContestId, x.SubmittedAtUtc });

        builder.HasOne(x => x.Contest)
            .WithMany(c => c.Submissions)
            .HasForeignKey(x => x.ContestId)
            .HasConstraintName("fk_contest_submissions_contest")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Problem)
            .WithMany()
            .HasForeignKey(x => x.ProblemId)
            .HasConstraintName("fk_contest_submissions_problem")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Participant)
            .WithMany(p => p.Submissions)
            .HasForeignKey(x => x.ParticipantId)
            .HasConstraintName("fk_contest_submissions_participant")
            .OnDelete(DeleteBehavior.Cascade);
    }
}
