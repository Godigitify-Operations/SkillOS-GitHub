using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Enum;

namespace SkillOS.Persistance.Configuration;

public class BadgeDefinitionConfiguration : IEntityTypeConfiguration<BadgeDefinition>
{
    private static readonly DateTime SeedDate = new(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<BadgeDefinition> builder)
    {
        builder.ToTable("tbl_badge_definitions");

        builder.Property(x => x.Key).IsRequired().HasMaxLength(80);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(160);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.Property(x => x.Issuer).IsRequired().HasMaxLength(120);
        builder.Property(x => x.Category).IsRequired().HasMaxLength(60);
        builder.Property(x => x.BadgeKey).IsRequired().HasMaxLength(40);
        builder.Property(x => x.ColorTheme).IsRequired().HasMaxLength(40);
        builder.Property(x => x.RuleJson).HasColumnType("jsonb");

        builder.HasIndex(x => x.Key)
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(x => new { x.Type, x.DisplayOrder });

        builder.HasData(
            new { Id = new Guid("b0000000-0000-0000-0000-000000000001"), Key = "elite_champion", Title = "Elite Champion", Description = (string?)"Finished in the top 5 of a rated SkillOS coding contest.", Issuer = "Techlearns", Type = BadgeType.Badge, Category = "Contests", BadgeKey = "trophy", ColorTheme = "amber", TriggerType = BadgeTriggerType.Automatic, IsRepeatable = true, DisplayOrder = 1, CreatedAt = SeedDate, IsDeleted = false, IsActive = true },
            new { Id = new Guid("b0000000-0000-0000-0000-000000000002"), Key = "api_specialist", Title = "API Specialist", Description = (string?)"Completed graded Web & APIs labs with at least 80% accuracy.", Issuer = "Techlearns", Type = BadgeType.Badge, Category = "Web & APIs", BadgeKey = "code", ColorTheme = "purple", TriggerType = BadgeTriggerType.Automatic, IsRepeatable = false, DisplayOrder = 2, CreatedAt = SeedDate, IsDeleted = false, IsActive = true },
            new { Id = new Guid("b0000000-0000-0000-0000-000000000003"), Key = "database_pro", Title = "Database Pro", Description = (string?)"Completed SQL, indexing, and data modeling labs with mastery.", Issuer = "Techlearns", Type = BadgeType.Badge, Category = "Databases", BadgeKey = "layers", ColorTheme = "blue", TriggerType = BadgeTriggerType.Automatic, IsRepeatable = false, DisplayOrder = 3, CreatedAt = SeedDate, IsDeleted = false, IsActive = true },
            new { Id = new Guid("b0000000-0000-0000-0000-000000000004"), Key = "cloud_ready", Title = "Cloud Ready", Description = (string?)"Completed Cloud & DevOps deployment and containerization labs.", Issuer = "Techlearns", Type = BadgeType.Badge, Category = "Cloud & DevOps", BadgeKey = "cloud", ColorTheme = "green", TriggerType = BadgeTriggerType.Automatic, IsRepeatable = false, DisplayOrder = 4, CreatedAt = SeedDate, IsDeleted = false, IsActive = true },
            new { Id = new Guid("b0000000-0000-0000-0000-000000000005"), Key = "dsa_solver", Title = "DSA Problem Solver", Description = (string?)"Solved 25+ algorithmic challenges across core DSA patterns.", Issuer = "Techlearns", Type = BadgeType.Badge, Category = "DSA", BadgeKey = "trophy", ColorTheme = "amber", TriggerType = BadgeTriggerType.Automatic, IsRepeatable = false, DisplayOrder = 5, CreatedAt = SeedDate, IsDeleted = false, IsActive = true },
            new { Id = new Guid("b0000000-0000-0000-0000-000000000006"), Key = "system_architect", Title = "System Architect", Description = (string?)"Completed System Design evaluations with >= 75% proficiency.", Issuer = "Techlearns", Type = BadgeType.Badge, Category = "System Design", BadgeKey = "layers", ColorTheme = "purple", TriggerType = BadgeTriggerType.Automatic, IsRepeatable = false, DisplayOrder = 6, CreatedAt = SeedDate, IsDeleted = false, IsActive = true },
            new { Id = new Guid("b0000000-0000-0000-0000-000000000007"), Key = "course_completed", Title = "Course Completion Certificate", Description = (string?)"Successfully completed all modules, labs, and assessments in a Techlearns course.", Issuer = "Techlearns", Type = BadgeType.Certificate, Category = "Courses", BadgeKey = "shield", ColorTheme = "green", TriggerType = BadgeTriggerType.Automatic, IsRepeatable = true, DisplayOrder = 7, CreatedAt = SeedDate, IsDeleted = false, IsActive = true }
        );
    }
}
