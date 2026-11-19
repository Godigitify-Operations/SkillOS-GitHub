namespace SkillOS.Domain.Enum;

/// <summary>
/// Permission-checkable screen. The integer value is the Menu primary key and is seeded by
/// MenuConfiguration — never renumber an existing member, as RolePermission/UserPermission rows
/// reference these values. Members are numbered {ModuleType}XX (e.g. Administration = 1 → 1XX).
/// Each endpoint declares the menu it guards via [SkillOSAccess(MenuTypes.X, PermissionType.Y)].
/// </summary>
public enum MenuTypes
{
    // Administration Module (1)
    ManageUsers = 101,
    ManageRoles = 102,
    ManageRolePermissions = 103,
    ManageUserPermissions = 104,
    ActivityLogs = 105,
    AdminDashboard = 106,
    ManageLearners = 107,

    // Learner Module (2)
    LearnerDashboard = 201,
    MyProfile = 202,

    // Settings Module (3)
    Settings = 301,
    SettingsAccount = 302,
    SettingsNotifications = 303,
    SettingsPrivacy = 304,

    // Institute Admin Module (4)
    InstituteDashboard = 401,
    InstituteCourses = 402,
    InstituteStudents = 403,
    InstituteSubmissions = 404,
    InstituteGrading = 405,
    InstituteReports = 406,
    InstituteSettings = 407,
}
