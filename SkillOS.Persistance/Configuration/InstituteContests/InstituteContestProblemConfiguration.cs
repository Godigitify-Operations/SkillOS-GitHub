using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Persistance.Configuration.InstituteContests;

public class InstituteContestProblemConfiguration : IEntityTypeConfiguration<InstituteContestProblem>
{
    public void Configure(EntityTypeBuilder<InstituteContestProblem> builder)
    {
        builder.ToTable("tbl_institute_contest_problems");

        builder.Property(x => x.Code).IsRequired().HasMaxLength(20);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Difficulty).IsRequired().HasMaxLength(20);
        builder.Property(x => x.RunnerTemplateOverrides)
            .HasColumnName("runner_templates")
            .HasColumnType("jsonb");
        builder.Property(x => x.FunctionSignature)
            .HasColumnName("function_signature")
            .HasColumnType("jsonb");

        builder.HasIndex(x => new { x.ContestId, x.Code })
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasOne(x => x.Contest)
            .WithMany(c => c.Problems)
            .HasForeignKey(x => x.ContestId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
