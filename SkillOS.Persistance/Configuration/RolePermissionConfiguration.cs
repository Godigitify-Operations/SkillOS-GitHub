using System;
using System.Linq;
using SkillOS.Domain.Enum;
using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class RolePermissionConfiguration : IEntityTypeConfiguration<RolePermission>
{
    /// <summary>
    /// Every seeded permission row, in id order — the id IS the index + 1, so rows are only ever
    /// APPENDED. Reordering this array renumbers live rows.
    ///
    /// Administrator gets the console; Learner gets the portal. Both get Settings: those screens are
    /// self-scoped and ungated, so the grant decides whether the row is drawn, not whether the page
    /// can be opened. A new custom role that is not granted Settings simply shows no Settings rows.
    /// </summary>
    private static readonly (Guid Role, MenuTypes Menu, List<PermissionType> Permissions)[] Grants =
    [
        // ── ids 1-11: Administrator ──
        (SeedData.AdminRoleId,   MenuTypes.ManageUsers,           PermissionTypeExtensions.AllPermission),
        (SeedData.AdminRoleId,   MenuTypes.ManageRoles,           PermissionTypeExtensions.AllPermission),
        (SeedData.AdminRoleId,   MenuTypes.ManageRolePermissions, PermissionTypeExtensions.ViewAddEdit),
        (SeedData.AdminRoleId,   MenuTypes.ManageUserPermissions, PermissionTypeExtensions.ViewAddEdit),
        (SeedData.AdminRoleId,   MenuTypes.ActivityLogs,          PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.AdminDashboard,        PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.ManageLearners,        PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.Settings,              PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.SettingsAccount,       PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.SettingsNotifications, PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.SettingsPrivacy,       PermissionTypeExtensions.ViewOnly),

        // ── ids 12-17: the Learner role's portal ──
        (SeedData.LearnerRoleId, MenuTypes.LearnerDashboard,      PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.MyProfile,             PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.Settings,              PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.SettingsAccount,       PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.SettingsNotifications, PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.SettingsPrivacy,       PermissionTypeExtensions.ViewOnly),

        // ── ids 18-28: InstituteAdmin ──
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteDashboard,   PermissionTypeExtensions.ViewOnly),
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteCourses,     PermissionTypeExtensions.AllPermission),
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteStudents,    PermissionTypeExtensions.AllPermission),
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteSubmissions, PermissionTypeExtensions.AllPermission),
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteGrading,     PermissionTypeExtensions.AllPermission),
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteReports,     PermissionTypeExtensions.ViewOnly),
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteSettings,    PermissionTypeExtensions.AllPermission),
        (SeedData.InstituteAdminRoleId, MenuTypes.Settings,             PermissionTypeExtensions.ViewOnly),
        (SeedData.InstituteAdminRoleId, MenuTypes.SettingsAccount,      PermissionTypeExtensions.ViewOnly),
        (SeedData.InstituteAdminRoleId, MenuTypes.SettingsNotifications,PermissionTypeExtensions.ViewOnly),
        (SeedData.InstituteAdminRoleId, MenuTypes.SettingsPrivacy,      PermissionTypeExtensions.ViewOnly),
    ];

    public void Configure(EntityTypeBuilder<RolePermission> builder)
    {
        // One permission row per role/menu pair.
        builder.HasIndex(rp => new { rp.RoleId, rp.MenuId }).IsUnique();

        builder.HasOne(rp => rp.Role)
            .WithMany(r => r.RolePermissions)
            .HasForeignKey(rp => rp.RoleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(rp => rp.Menu)
            .WithMany(m => m.RolePermissions)
            .HasForeignKey(rp => rp.MenuId)
            .OnDelete(DeleteBehavior.Restrict);

        // Ids are explicit and stable so re-running the seed does not churn rows.
        builder.HasData(Grants.Select((grant, index) => new RolePermission
        {
            Id = index + 1,
            RoleId = grant.Role,
            MenuId = (int)grant.Menu,
            Permissions = grant.Permissions,
            IsActive = true,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = false
        }));
    }
}
