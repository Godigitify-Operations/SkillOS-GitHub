using SkillOS.Domain.Enum;
using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class ModuleConfiguration : IEntityTypeConfiguration<Module>
{
    private static readonly DateTime SeedDate = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<Module> builder)
    {
        builder.HasKey(m => m.Id);

        builder.Property(m => m.Name)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(m => m.Description)
            .HasMaxLength(500);

        builder.HasData(
            new Module { Id = (int)ModuleType.Administration, Name = "Administration", Description = "User, role and permission management, and the activity audit trail", CreatedAt = SeedDate, IsDeleted = false },
            new Module { Id = (int)ModuleType.Learner,        Name = "Learner",        Description = "The learner portal's home and profile screens", CreatedAt = SeedDate, IsDeleted = false },
            new Module { Id = (int)ModuleType.Settings,       Name = "Settings",       Description = "Account, notification and privacy settings", CreatedAt = SeedDate, IsDeleted = false },
            new Module { Id = (int)ModuleType.InstituteAdmin, Name = "Institute Admin", Description = "University and Institute Administration for courses, labs, students, and grading", CreatedAt = SeedDate, IsDeleted = false }
        );
    }
}
