/**
 * Enums mirroring SkillOS.Domain/Enum/*.
 *
 * These integer values are PRIMARY KEYS in the database (seeded by MenuConfiguration /
 * ModuleConfiguration and referenced by permission rows), and they cross the wire as integers
 * because the API registers no JsonStringEnumConverter. Never renumber an existing member.
 */

export const PermissionType = {
  View: 1,
  Add: 2,
  Edit: 3,
  Delete: 4,
} as const;
export type PermissionType = (typeof PermissionType)[keyof typeof PermissionType];

/**
 * Mirrors `SkillOS.Domain/Enum/MenuTypes.cs`. Members are numbered `{ModuleType}XX`, so the
 * leading digit names the module a menu belongs to — 1XX Administration, 2XX Learner, 3XX Settings.
 *
 * The sidebar does not read this file: navigation comes from the API, which sends each menu's
 * route, icon and section. What this list is for is `can(MenuType.X, PermissionType.Y)` — naming a
 * menu when a screen gates a control. It has to stay complete: a menu the API authorizes but this
 * file does not name cannot be asked about.
 */
export const MenuType = {
  // Administration (1)
  ManageUsers: 101,
  ManageRoles: 102,
  ManageRolePermissions: 103,
  ManageUserPermissions: 104,
  ActivityLogs: 105,
  AdminDashboard: 106,
  ManageLearners: 107,
  ManageInstitutes: 108,
  ManageBatches: 109,
  ManageMentors: 110,

  // Learner (2)
  LearnerDashboard: 201,
  MyProfile: 202,
  SkillPassport: 203,
  StudentContests: 204,
  StudentLeaderboard: 205,
  CodeStudio: 206,
  StudentSubmissions: 207,

  // Settings (3)
  Settings: 301,
  SettingsAccount: 302,
  SettingsNotifications: 303,
  SettingsPrivacy: 304,

  // Institute Admin (4)
  InstituteDashboard: 401,
  InstituteCourses: 402,
  InstituteStudents: 403,
  InstituteSubmissions: 404,
  InstituteGrading: 405,
  InstituteReports: 406,
  InstituteSettings: 407,
  InstituteContests: 408,
  InstituteProgrammes: 409,
} as const;
export type MenuType = (typeof MenuType)[keyof typeof MenuType];

/**
 * Where a menu is drawn — `SkillOS.Domain/Enum/NavSection.cs`. Portal is the learner's flat
 * list, Console is grouped by module under a heading, Pinned sits at the foot of the sidebar.
 */
export const NavSection = {
  Portal: 1,
  Console: 2,
  Pinned: 3,
} as const;
export type NavSection = (typeof NavSection)[keyof typeof NavSection];

/**
 * Which way a one-time code is delivered — `SkillOS.Domain/Enum/VerificationChannel.cs`.
 *
 * `Phone` is declared and cannot be used yet: `SmsChannel.IsEnabled` is hard false on the API, so
 * `POST /api/auth/verification/send` answers `VERIF_005` (channel unavailable) for it. Declared
 * anyway because the value is what the column stores, and leaving it out would not stop anyone
 * sending a `2` — it would only stop this app naming it.
 */
export const VerificationChannel = {
  Email: 1,
  Phone: 2,
} as const;
export type VerificationChannel = (typeof VerificationChannel)[keyof typeof VerificationChannel];

export const VerificationPurpose = {
  Registration: 1,
  PasswordReset: 2,
} as const;
export type VerificationPurpose = (typeof VerificationPurpose)[keyof typeof VerificationPurpose];

// ── Course labs — mirror SkillOS.Domain/Enum/Lab*.cs, ContentVisibility.cs, AttachmentType.cs ──
// The API has no string-enum converter: these cross the wire as their integer values.

export const LabCategory = { Guided: 1, Practice: 2, Project: 3 } as const;
export type LabCategory = (typeof LabCategory)[keyof typeof LabCategory];

export const LabSubmissionType = { Code: 1, File: 2, Link: 3 } as const;
export type LabSubmissionType = (typeof LabSubmissionType)[keyof typeof LabSubmissionType];

export const LabRuntimeLanguage = {
  JavaScript: 1,
  TypeScript: 2,
  Python: 3,
  CSharp: 4,
  Java: 5,
  Cpp: 6,
  HtmlCssJs: 7,
  Sql: 8,
  Go: 9,
  Other: 99,
} as const;
export type LabRuntimeLanguage = (typeof LabRuntimeLanguage)[keyof typeof LabRuntimeLanguage];

export const ContentVisibility = { Draft: 1, VisibleToStudents: 2, Hidden: 3 } as const;
export type ContentVisibility = (typeof ContentVisibility)[keyof typeof ContentVisibility];

export const AttachmentType = { File: 1, Video: 2, ExternalUrl: 3 } as const;
export type AttachmentType = (typeof AttachmentType)[keyof typeof AttachmentType];

// ── Skill Passport — mirror SkillOS.Domain/Enum/SkillCategory.cs ──
export const SkillCategory = {
  ProgrammingLanguages: 1,
  FrontendAndWeb: 2,
  BackendAndApis: 3,
  Mobile: 4,
  DataAndDatabases: 5,
  AiAndDataScience: 6,
  DevOpsCloudAndTools: 7,
  CoreCs: 8,
} as const;
export type SkillCategory = (typeof SkillCategory)[keyof typeof SkillCategory];

// ── Cohorts — mirror SkillOS.Domain/Enum/CohortEnums.cs ──
export const CohortType = {
  University: 1,
  Public: 2,
} as const;
export type CohortType = (typeof CohortType)[keyof typeof CohortType];

export const CohortDeliveryMode = {
  Online: 1,
  Offline: 2,
  Hybrid: 3,
} as const;
export type CohortDeliveryMode = (typeof CohortDeliveryMode)[keyof typeof CohortDeliveryMode];

export const CohortVisibility = {
  Private: 1,
  Unlisted: 2,
  Public: 3,
} as const;
export type CohortVisibility = (typeof CohortVisibility)[keyof typeof CohortVisibility];

export const CohortStatus = {
  Draft: 1,
  Open: 2,
  InProgress: 3,
  Completed: 4,
  Cancelled: 5,
} as const;
export type CohortStatus = (typeof CohortStatus)[keyof typeof CohortStatus];

export const CohortMemberStatus = {
  Active: 1,
  Completed: 2,
  Withdrawn: 3,
  Transferred: 4,
} as const;
export type CohortMemberStatus = (typeof CohortMemberStatus)[keyof typeof CohortMemberStatus];

export const ProgrammeStatus = {
  Draft: 1,
  Active: 2,
  Archived: 3,
} as const;
export type ProgrammeStatus = (typeof ProgrammeStatus)[keyof typeof ProgrammeStatus];

export const ProgrammeMode = {
  FullTime: 1,
  PartTime: 2,
  Online: 3,
  Hybrid: 4,
  Distance: 5,
} as const;
export type ProgrammeMode = (typeof ProgrammeMode)[keyof typeof ProgrammeMode];

export const EducationLevel = {
  PreMatricPrimary: 1,
  PreMatricSecondary: 2,
  PostMatricSeniorSecondary: 3,
  UnderGraduate: 4,
  PostGraduate: 5,
  Doctoral: 6,
  PostDoctoral: 7,
  Diploma: 8,
  Professional: 9,
} as const;
export type EducationLevel = (typeof EducationLevel)[keyof typeof EducationLevel];

