using System;
using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class RoleConfiguration : IEntityTypeConfiguration<Role>
{
    public void Configure(EntityTypeBuilder<Role> builder)
    {
        builder.Property(r => r.Name).IsRequired().HasMaxLength(200);
        builder.Property(r => r.Description).HasMaxLength(500);

        builder.HasIndex(r => r.Name).IsUnique();

        // Administrator is the bootstrap role (see RolePermissionConfiguration, UserRoleConfiguration).
        // Learner is assigned by id at registration, so it must exist; it holds only portal grants.
        builder.HasData(
            new Role
            {
                Id = SeedData.AdminRoleId,
                Name = "Administrator",
                Description = "Full access to every administration menu",
                IsActive = true,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            },
            new Role
            {
                Id = SeedData.LearnerRoleId,
                Name = "Learner",
                Description = "Self-registered learner account",
                IsActive = true,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            },
            new Role
            {
                Id = SeedData.InstituteAdminRoleId,
                Name = "InstituteAdmin",
                Description = "University & Institute Administrator for courses, labs, students, and grading",
                IsActive = true,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            },
            new Role
            {
                Id = SeedData.InstructorRoleId,
                Name = "Instructor",
                Description = "Faculty instructor/mentor assigned to batches for courses, submissions, and grading",
                IsActive = true,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            },
            new Role
            {
                Id = SeedData.SkillOSMentorRoleId,
                Name = "SkillOSMentor",
                Description = "Mentor/instructor assigned to individual SkillOS catalog courses",
                IsActive = true,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            }
        );
    }
}
