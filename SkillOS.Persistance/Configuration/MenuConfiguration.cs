using SkillOS.Domain.Enum;
using SkillOS.Domain.User;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkillOS.Persistance.Configuration;

public class MenuConfiguration : IEntityTypeConfiguration<Menu>
{
    private static readonly DateTime SeedDate = new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<Menu> builder)
    {
        builder.HasKey(m => m.Id);

        builder.Property(m => m.Name)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(m => m.Description)
            .HasMaxLength(500);

        builder.HasOne(m => m.Module)
            .WithMany(m => m.Menus)
            .HasForeignKey(m => m.ModuleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Property(m => m.Route)
            .HasMaxLength(200);

        builder.Property(m => m.Icon)
            .HasMaxLength(64);

        // Restrict, not Cascade: deleting a parent menu that still has children is a mistake, and a
        // cascade would quietly take rows that permission grants point at.
        builder.HasOne(m => m.ParentMenu)
            .WithMany(m => m.Children)
            .HasForeignKey(m => m.ParentMenuId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasData(
            // ── Administration (1) — console ──────────────────────────────────────────────
            // NavSection.Portal, not Console: the dashboard sits flat at the top of the column, above
            // every module heading — one landing-screen row per user type, never grouped under a module.
            new Menu { Id = (int)MenuTypes.AdminDashboard,         ModuleId = (int)ModuleType.Administration, Name = "Dashboard",              Description = "The console's landing screen",                                  Route = "/admin",                  Icon = "LayoutDashboard", DisplayOrder = 1, NavSection = NavSection.Portal,  CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.ManageUsers,            ModuleId = (int)ModuleType.Administration, Name = "Manage Users",           Description = "Create, edit and deactivate user accounts",                     Route = "/admin/users",            Icon = "Users",           DisplayOrder = 2, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.AllPermission },
            new Menu { Id = (int)MenuTypes.ManageRoles,            ModuleId = (int)ModuleType.Administration, Name = "Manage Roles",           Description = "Create and edit roles",                                         Route = "/admin/roles",            Icon = "ShieldCheck",     DisplayOrder = 3, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.AllPermission },
            new Menu { Id = (int)MenuTypes.ManageRolePermissions,  ModuleId = (int)ModuleType.Administration, Name = "Role Permissions",       Description = "Grant menu permissions to a role",                              Route = "/admin/role-permissions", Icon = "KeyRound",        DisplayOrder = 4, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewAddEdit },
            new Menu { Id = (int)MenuTypes.ManageUserPermissions,  ModuleId = (int)ModuleType.Administration, Name = "User Permissions",       Description = "Override role permissions for an individual user",              Route = "/admin/user-permissions", Icon = "UserCog",         DisplayOrder = 5, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewAddEdit },
            new Menu { Id = (int)MenuTypes.ActivityLogs,           ModuleId = (int)ModuleType.Administration, Name = "Activity Logs",          Description = "Audit trail of entity changes",                                 Route = "/admin/activity-logs",    Icon = "ScrollText",      DisplayOrder = 6, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.ManageLearners,         ModuleId = (int)ModuleType.Administration, Name = "Manage Learners",        Description = "Browse learner records",                                        Route = "/admin/learners",         Icon = "GraduationCap",   DisplayOrder = 7, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },

            // ── Learner (2) — portal ──────────────────────────────────────────────────────
            new Menu { Id = (int)MenuTypes.LearnerDashboard,       ModuleId = (int)ModuleType.Learner,        Name = "Home",                   Description = "The learner portal's landing screen",                           Route = "/dashboard",              Icon = "LayoutDashboard", DisplayOrder = 1, NavSection = NavSection.Portal,  CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.MyProfile,              ModuleId = (int)ModuleType.Learner,        Name = "Profile",                Description = "The learner's own profile",                                     Route = "/profile",                Icon = "User",            DisplayOrder = 2, NavSection = NavSection.Portal,  CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },

            // ── Settings (3) — pinned to the foot of the column ───────────────────────────
            // 301 has no Route: it is the expandable parent, and a row that both navigates and
            // expands is two controls in one target.
            new Menu { Id = (int)MenuTypes.Settings,               ModuleId = (int)ModuleType.Settings,       Name = "Settings",               Description = "Account settings",                                              Route = null,                      Icon = "Settings",        DisplayOrder = 1, NavSection = NavSection.Pinned, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.SettingsAccount,        ModuleId = (int)ModuleType.Settings,       Name = "Account",                Description = "Name, email and password",                                      Route = "/settings/account",       Icon = "UserCog",         DisplayOrder = 2, NavSection = NavSection.Pinned, ParentMenuId = (int)MenuTypes.Settings, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.SettingsNotifications,  ModuleId = (int)ModuleType.Settings,       Name = "Notifications",          Description = "Which channels this account hears from",                        Route = "/settings/notifications", Icon = "BellRing",        DisplayOrder = 3, NavSection = NavSection.Pinned, ParentMenuId = (int)MenuTypes.Settings, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.SettingsPrivacy,        ModuleId = (int)ModuleType.Settings,       Name = "Privacy & Security",     Description = "Privacy and security preferences",                              Route = "/settings/privacy",       Icon = "ShieldCheck",     DisplayOrder = 4, NavSection = NavSection.Pinned, ParentMenuId = (int)MenuTypes.Settings, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },

            // ── Institute Admin (4) — console ─────────────────────────────────────────────
            new Menu { Id = (int)MenuTypes.InstituteDashboard,     ModuleId = (int)ModuleType.InstituteAdmin, Name = "Dashboard",              Description = "Institute admin portal dashboard",                             Route = "/institute-admin",            Icon = "LayoutDashboard", DisplayOrder = 1, NavSection = NavSection.Portal,  CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.InstituteCourses,       ModuleId = (int)ModuleType.InstituteAdmin, Name = "Courses",                Description = "Manage college courses and interactive labs",                   Route = "/institute-admin/courses",    Icon = "BookOpen",        DisplayOrder = 2, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.AllPermission },
            new Menu { Id = (int)MenuTypes.InstituteStudents,      ModuleId = (int)ModuleType.InstituteAdmin, Name = "Students",               Description = "Manage enrolled students and roll numbers",                     Route = "/institute-admin/students",   Icon = "Users",           DisplayOrder = 3, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.AllPermission },
            new Menu { Id = (int)MenuTypes.InstituteSubmissions,   ModuleId = (int)ModuleType.InstituteAdmin, Name = "Submissions",            Description = "View student lab submissions",                                  Route = "/institute-admin/submissions",Icon = "FileText",        DisplayOrder = 4, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.AllPermission },
            new Menu { Id = (int)MenuTypes.InstituteGrading,       ModuleId = (int)ModuleType.InstituteAdmin, Name = "Grading",                Description = "Evaluate and score student submissions",                        Route = "/institute-admin/grading",    Icon = "CheckSquare",     DisplayOrder = 5, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.AllPermission },
            new Menu { Id = (int)MenuTypes.InstituteReports,       ModuleId = (int)ModuleType.InstituteAdmin, Name = "Reports",                Description = "Institute performance and analytics reports",                   Route = "/institute-admin/reports",    Icon = "BarChart3",       DisplayOrder = 6, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.ViewOnly },
            new Menu { Id = (int)MenuTypes.InstituteSettings,      ModuleId = (int)ModuleType.InstituteAdmin, Name = "Institute Settings",     Description = "Configure grading rules and college profile",                   Route = "/institute-admin/settings",   Icon = "Settings",        DisplayOrder = 7, NavSection = NavSection.Console, CreatedAt = SeedDate, IsDeleted = false, PermissionsSupported = PermissionTypeExtensions.AllPermission }
        );
    }
}
