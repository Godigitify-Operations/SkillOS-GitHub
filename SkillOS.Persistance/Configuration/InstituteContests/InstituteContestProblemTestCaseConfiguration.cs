using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestProblemTestCaseConfiguration : IEntityTypeConfiguration<InstituteContestProblemTestCase>
{
    public void Configure(EntityTypeBuilder<InstituteContestProblemTestCase> builder)
    {
        builder.ToTable("tbl_institute_contest_problem_test_cases");

        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.ExpectedOutput).IsRequired();
        builder.Property(x => x.PointsWeight).HasDefaultValue(10);
        builder.Property(x => x.IsHidden).HasDefaultValue(false);

        builder.HasIndex(x => new { x.ProblemId, x.OrderIndex });

        builder.HasOne(x => x.Problem)
            .WithMany(p => p.TestCases)
            .HasForeignKey(x => x.ProblemId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
