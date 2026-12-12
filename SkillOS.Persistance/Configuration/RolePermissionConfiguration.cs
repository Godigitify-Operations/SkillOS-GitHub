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
    /// Every seeded permission row. The id is the index + 1, so only ever append — reordering
    /// renumbers live rows.
    /// </summary>
    private static readonly (Guid Role, MenuTypes Menu, List<PermissionType> Permissions)[] Grants =
    [
        // ids 1-11: Administrator
        (SeedData.AdminRoleId,   MenuTypes.ManageUsers,           PermissionTypeExtensions.AllPermission),
        (SeedData.AdminRoleId,   MenuTypes.ManageRoles,           PermissionTypeExtensions.AllPermission),
        (SeedData.AdminRoleId,   MenuTypes.ManageRolePermissions, PermissionTypeExtensions.ViewAddEdit),
        (SeedData.AdminRoleId,   MenuTypes.ManageUserPermissions, PermissionTypeExtensions.ViewAddEdit),
        (SeedData.AdminRoleId,   MenuTypes.ActivityLogs,          PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.AdminDashboard,        PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.ManageLearners,        PermissionTypeExtensions.AllPermission),
        (SeedData.AdminRoleId,   MenuTypes.Settings,              PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.SettingsAccount,       PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.SettingsNotifications, PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,   MenuTypes.SettingsPrivacy,       PermissionTypeExtensions.ViewOnly),

        // ids 12-17: Learner
        (SeedData.LearnerRoleId, MenuTypes.LearnerDashboard,      PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.MyProfile,             PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.Settings,              PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.SettingsAccount,       PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.SettingsNotifications, PermissionTypeExtensions.ViewOnly),
        (SeedData.LearnerRoleId, MenuTypes.SettingsPrivacy,       PermissionTypeExtensions.ViewOnly),

        // ids 18-28: InstituteAdmin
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

        // id 29: Learner — Skill Passport (appended so existing grant ids stay unchanged)
        (SeedData.LearnerRoleId, MenuTypes.SkillPassport,               PermissionTypeExtensions.ViewAddEdit),

        // ids 30-31: InstituteContests (appended after SkillPassport)
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteContests,    PermissionTypeExtensions.AllPermission),
        (SeedData.AdminRoleId,          MenuTypes.InstituteContests,    PermissionTypeExtensions.AllPermission),

        // id 32: SuperAdmin — Courses
        (SeedData.AdminRoleId,          MenuTypes.InstituteCourses,     PermissionTypeExtensions.AllPermission),

        // ids 33-41: Instructor
        (SeedData.InstructorRoleId, MenuTypes.InstituteDashboard,   PermissionTypeExtensions.ViewOnly),
        (SeedData.InstructorRoleId, MenuTypes.InstituteCourses,     PermissionTypeExtensions.ViewOnly),
        (SeedData.InstructorRoleId, MenuTypes.InstituteStudents,    PermissionTypeExtensions.ViewOnly),
        (SeedData.InstructorRoleId, MenuTypes.InstituteSubmissions, PermissionTypeExtensions.AllPermission),
        (SeedData.InstructorRoleId, MenuTypes.InstituteGrading,     PermissionTypeExtensions.AllPermission),
        (SeedData.InstructorRoleId, MenuTypes.Settings,             PermissionTypeExtensions.ViewOnly),
        (SeedData.InstructorRoleId, MenuTypes.SettingsAccount,      PermissionTypeExtensions.ViewOnly),
        (SeedData.InstructorRoleId, MenuTypes.SettingsNotifications,PermissionTypeExtensions.ViewOnly),
        (SeedData.InstructorRoleId, MenuTypes.SettingsPrivacy,      PermissionTypeExtensions.ViewOnly),

        // id 42: Learner — Contests
        (SeedData.LearnerRoleId,        MenuTypes.StudentContests,      PermissionTypeExtensions.ViewOnly),

        // id 43: Learner — Leaderboard
        (SeedData.LearnerRoleId,        MenuTypes.StudentLeaderboard,   PermissionTypeExtensions.ViewOnly),

        // ids 44-46: InstituteProgrammes (appended so existing grant ids stay unchanged)
        (SeedData.InstituteAdminRoleId, MenuTypes.InstituteProgrammes, PermissionTypeExtensions.AllPermission),
        (SeedData.AdminRoleId,          MenuTypes.InstituteProgrammes, PermissionTypeExtensions.AllPermission),
        (SeedData.InstructorRoleId,     MenuTypes.InstituteProgrammes, PermissionTypeExtensions.ViewOnly),

        // ids 47-48: CodeStudio (appended so existing grant ids stay unchanged)
        (SeedData.LearnerRoleId,        MenuTypes.CodeStudio,          PermissionTypeExtensions.ViewOnly),
        (SeedData.AdminRoleId,          MenuTypes.CodeStudio,          PermissionTypeExtensions.ViewOnly),
    ];

    public void Configure(EntityTypeBuilder<RolePermission> builder)
    {
        builder.HasIndex(rp => new { rp.RoleId, rp.MenuId }).IsUnique();

        builder.HasOne(rp => rp.Role)
            .WithMany(r => r.RolePermissions)
            .HasForeignKey(rp => rp.RoleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(rp => rp.Menu)
            .WithMany(m => m.RolePermissions)
            .HasForeignKey(rp => rp.MenuId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasData(Grants.Select((grant, index) => new RolePermission
        {
            Id = index + 1,
            RoleId = grant.Role,
            MenuId = (int)grant.Menu,
            Permissions = grant.Permissions,
            IsActive = grant.Menu != MenuTypes.InstituteGrading,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = grant.Menu == MenuTypes.InstituteGrading
        }));
    }
}
