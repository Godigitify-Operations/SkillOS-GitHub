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
    /// Every seeded permission row, with its id spelled out. Ids are never reused or renumbered: a
    /// removed grant leaves a gap (the migration deletes that row), and a new one takes the next
    /// unused id. Highest id in use: 61.
    /// </summary>
    private static readonly (int Id, Guid Role, MenuTypes Menu, List<PermissionType> Permissions)[] Grants =
    [
        // Administrator (super admin) holds exactly: Dashboard, Institutes, Students, Programmes,
        // Courses, Contests, Submissions, Roles & Permissions, Activity Log. Ids 1, 3, 4, 8-11 and 48
        // (Manage Users, Role/User Permissions, Settings, Code Studio) were removed on purpose.
        ( 2, SeedData.AdminRoleId,   MenuTypes.ManageRoles,           PermissionTypeExtensions.AllPermission),
        ( 5, SeedData.AdminRoleId,   MenuTypes.ActivityLogs,          PermissionTypeExtensions.ViewOnly),
        ( 6, SeedData.AdminRoleId,   MenuTypes.AdminDashboard,        PermissionTypeExtensions.ViewOnly),
        ( 7, SeedData.AdminRoleId,   MenuTypes.ManageLearners,        PermissionTypeExtensions.AllPermission),

        // ids 12-17: Learner
        (12, SeedData.LearnerRoleId, MenuTypes.LearnerDashboard,      PermissionTypeExtensions.ViewOnly),
        (13, SeedData.LearnerRoleId, MenuTypes.MyProfile,             PermissionTypeExtensions.ViewOnly),
        (14, SeedData.LearnerRoleId, MenuTypes.Settings,              PermissionTypeExtensions.ViewOnly),
        (15, SeedData.LearnerRoleId, MenuTypes.SettingsAccount,       PermissionTypeExtensions.ViewOnly),
        (16, SeedData.LearnerRoleId, MenuTypes.SettingsNotifications, PermissionTypeExtensions.ViewOnly),
        (17, SeedData.LearnerRoleId, MenuTypes.SettingsPrivacy,       PermissionTypeExtensions.ViewOnly),

        // ids 18-28: InstituteAdmin
        (18, SeedData.InstituteAdminRoleId, MenuTypes.InstituteDashboard,   PermissionTypeExtensions.ViewOnly),
        (19, SeedData.InstituteAdminRoleId, MenuTypes.InstituteCourses,     PermissionTypeExtensions.AllPermission),
        (20, SeedData.InstituteAdminRoleId, MenuTypes.InstituteStudents,    PermissionTypeExtensions.AllPermission),
        (21, SeedData.InstituteAdminRoleId, MenuTypes.InstituteSubmissions, PermissionTypeExtensions.AllPermission),
        (22, SeedData.InstituteAdminRoleId, MenuTypes.InstituteGrading,     PermissionTypeExtensions.AllPermission),
        (23, SeedData.InstituteAdminRoleId, MenuTypes.InstituteReports,     PermissionTypeExtensions.ViewOnly),
        (24, SeedData.InstituteAdminRoleId, MenuTypes.InstituteSettings,    PermissionTypeExtensions.AllPermission),
        (25, SeedData.InstituteAdminRoleId, MenuTypes.Settings,             PermissionTypeExtensions.ViewOnly),
        (26, SeedData.InstituteAdminRoleId, MenuTypes.SettingsAccount,      PermissionTypeExtensions.ViewOnly),
        (27, SeedData.InstituteAdminRoleId, MenuTypes.SettingsNotifications,PermissionTypeExtensions.ViewOnly),
        (28, SeedData.InstituteAdminRoleId, MenuTypes.SettingsPrivacy,      PermissionTypeExtensions.ViewOnly),

        // id 29: Learner — Skill Passport (appended so existing grant ids stay unchanged)
        (29, SeedData.LearnerRoleId, MenuTypes.SkillPassport,               PermissionTypeExtensions.ViewAddEdit),

        // ids 30-31: InstituteContests (appended after SkillPassport)
        (30, SeedData.InstituteAdminRoleId, MenuTypes.InstituteContests,    PermissionTypeExtensions.AllPermission),
        (31, SeedData.AdminRoleId,          MenuTypes.InstituteContests,    PermissionTypeExtensions.AllPermission),

        // id 32: SuperAdmin — Courses
        (32, SeedData.AdminRoleId,          MenuTypes.InstituteCourses,     PermissionTypeExtensions.AllPermission),

        // ids 33-41: Instructor (aligned with InstituteAdmin)
        (33, SeedData.InstructorRoleId, MenuTypes.InstituteDashboard,   PermissionTypeExtensions.ViewOnly),
        (34, SeedData.InstructorRoleId, MenuTypes.InstituteCourses,     PermissionTypeExtensions.AllPermission),
        (35, SeedData.InstructorRoleId, MenuTypes.InstituteStudents,    PermissionTypeExtensions.AllPermission),
        (36, SeedData.InstructorRoleId, MenuTypes.InstituteSubmissions, PermissionTypeExtensions.AllPermission),
        (37, SeedData.InstructorRoleId, MenuTypes.InstituteGrading,     PermissionTypeExtensions.AllPermission),
        (38, SeedData.InstructorRoleId, MenuTypes.Settings,             PermissionTypeExtensions.ViewOnly),
        (39, SeedData.InstructorRoleId, MenuTypes.SettingsAccount,      PermissionTypeExtensions.ViewOnly),
        (40, SeedData.InstructorRoleId, MenuTypes.SettingsNotifications,PermissionTypeExtensions.ViewOnly),
        (41, SeedData.InstructorRoleId, MenuTypes.SettingsPrivacy,      PermissionTypeExtensions.ViewOnly),

        // id 42: Learner — Contests
        (42, SeedData.LearnerRoleId,        MenuTypes.StudentContests,      PermissionTypeExtensions.ViewOnly),

        // id 43: Learner — Leaderboard
        (43, SeedData.LearnerRoleId,        MenuTypes.StudentLeaderboard,   PermissionTypeExtensions.ViewOnly),

        // ids 44-46: InstituteProgrammes (appended so existing grant ids stay unchanged)
        (44, SeedData.InstituteAdminRoleId, MenuTypes.InstituteProgrammes, PermissionTypeExtensions.AllPermission),
        (45, SeedData.AdminRoleId,          MenuTypes.InstituteProgrammes, PermissionTypeExtensions.AllPermission),
        (46, SeedData.InstructorRoleId,     MenuTypes.InstituteProgrammes, PermissionTypeExtensions.ViewOnly),

        // id 47: CodeStudio
        (47, SeedData.LearnerRoleId,        MenuTypes.CodeStudio,          PermissionTypeExtensions.ViewOnly),

        // id 49: SuperAdmin — Institutes
        (49, SeedData.AdminRoleId,      MenuTypes.ManageInstitutes,    PermissionTypeExtensions.AllPermission),

        // id 50: SuperAdmin — Submissions
        (50, SeedData.AdminRoleId,      MenuTypes.InstituteSubmissions, PermissionTypeExtensions.AllPermission),

        // id 51: SuperAdmin — Batches
        (51, SeedData.AdminRoleId,      MenuTypes.ManageBatches,        PermissionTypeExtensions.AllPermission),

        // id 52: Learner — Submissions
        (52, SeedData.LearnerRoleId,       MenuTypes.StudentSubmissions,   PermissionTypeExtensions.AllPermission),

        // ids 53-55: Instructor — remaining InstituteAdmin grants
        (53, SeedData.InstructorRoleId,    MenuTypes.InstituteReports,     PermissionTypeExtensions.ViewOnly),
        (54, SeedData.InstructorRoleId,    MenuTypes.InstituteSettings,    PermissionTypeExtensions.AllPermission),
        (55, SeedData.InstructorRoleId,    MenuTypes.InstituteContests,    PermissionTypeExtensions.AllPermission),

        // ids 56-61: SkillOSMentor — individual SkillOS courses & submissions only
        (56, SeedData.SkillOSMentorRoleId, MenuTypes.InstituteCourses,     PermissionTypeExtensions.AllPermission),
        (57, SeedData.SkillOSMentorRoleId, MenuTypes.InstituteSubmissions, PermissionTypeExtensions.AllPermission),
        (58, SeedData.SkillOSMentorRoleId, MenuTypes.Settings,             PermissionTypeExtensions.ViewOnly),
        (59, SeedData.SkillOSMentorRoleId, MenuTypes.SettingsAccount,      PermissionTypeExtensions.ViewOnly),
        (60, SeedData.SkillOSMentorRoleId, MenuTypes.SettingsNotifications,PermissionTypeExtensions.ViewOnly),
        (61, SeedData.SkillOSMentorRoleId, MenuTypes.SettingsPrivacy,      PermissionTypeExtensions.ViewOnly),

        // id 62: SuperAdmin — Mentors
        (62, SeedData.AdminRoleId,         MenuTypes.ManageMentors,        PermissionTypeExtensions.AllPermission),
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

        builder.HasData(Grants.Select(grant => new RolePermission
        {
            Id = grant.Id,
            RoleId = grant.Role,
            MenuId = (int)grant.Menu,
            Permissions = grant.Permissions,
            IsActive = grant.Menu != MenuTypes.InstituteGrading,
            CreatedAt = SeedData.SeedDate,
            IsDeleted = grant.Menu == MenuTypes.InstituteGrading
        }));
    }
}
