using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class UserRoleConfiguration : IEntityTypeConfiguration<UserRole>
{
    public void Configure(EntityTypeBuilder<UserRole> builder)
    {
        // One row per user/role pair. The preprocessor joins through this to resolve permissions.
        builder.HasIndex(ur => new { ur.UserId, ur.RoleId }).IsUnique();

        builder.HasOne(ur => ur.User)
            .WithMany(u => u.UserRoles)
            .HasForeignKey(ur => ur.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(ur => ur.Role)
            .WithMany(r => r.UserRoles)
            .HasForeignKey(ur => ur.RoleId)
            .OnDelete(DeleteBehavior.Restrict);

        // Binds the seeded admin to the Administrator role — without this the admin has no access.
        builder.HasData(
            new UserRole
            {
                Id = 1,
                UserId = SeedData.AdminUserId,
                RoleId = SeedData.AdminRoleId,
                IsActive = true,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            },
            new UserRole
            {
                Id = 1000,
                UserId = SeedData.InstituteAdminUserId,
                RoleId = SeedData.InstituteAdminRoleId,
                IsActive = true,
                CreatedAt = SeedData.SeedDate,
                IsDeleted = false
            }
        );
    }
}
