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

        // The bootstrap role. Its permissions are seeded by RolePermissionConfiguration and it is
        // bound to the admin user by UserRoleConfiguration — together they are the only way into
        // a fresh database, since no user flag grants implicit access.
        //
        // Learner is seeded alongside it because the registration endpoint assigns it by id: a
        // public signup does not get to choose its own role, so the role has to already be there.
        // It deliberately holds NO RolePermission rows — every MenuTypes member today is an
        // administration screen, and granting a learner one would be worse than granting none.
        // Learners still reach [SkillOSAuthenticated] endpoints (their inbox, their own profile),
        // which resolve the caller from UserContext and check no menu permission.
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
            }
        );
    }
}
