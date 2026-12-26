namespace SkillOS.Domain.Enum;

/// <summary>
/// Values are Menu primary keys seeded by MenuConfiguration and referenced by permission rows —
/// never renumber. Numbered {ModuleType}XX.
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
    ManageInstitutes = 108,
    ManageBatches = 109,
    ManageMentors = 110,

    // Learner Module (2)
    LearnerDashboard = 201,
    MyProfile = 202,
    SkillPassport = 203,
    StudentContests = 204,
    StudentLeaderboard = 205,
    CodeStudio = 206,
    StudentSubmissions = 207,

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
    InstituteContests = 408,
    InstituteProgrammes = 409,
}
