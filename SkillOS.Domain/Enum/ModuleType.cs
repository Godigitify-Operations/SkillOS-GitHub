namespace SkillOS.Domain.Enum;

/// <summary>
/// Top-level functional module. The integer value is the Module primary key and is seeded by
/// ModuleConfiguration — never renumber an existing member, as RolePermission/UserPermission
/// rows and the Menu.ModuleId foreign key reference these values.
/// </summary>
public enum ModuleType
{
    /// <summary>Back-office identity: users, roles, permissions and the audit trail.</summary>
    Administration = 1,

    /// <summary>The learner's own portal — its home and profile.</summary>
    Learner = 2,

    /// <summary>Account settings. Its menus are granted to every seeded role.</summary>
    Settings = 3,

    /// <summary>University / Institute administration: courses, labs, students, grading and reports.</summary>
    InstituteAdmin = 4,
}
