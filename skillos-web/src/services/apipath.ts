/**
 * Every API path in one place. Two rules the whole client depends on:
 *
 * 1. **No leading slash, no `/api` prefix.** The transport supplies the base, so `users/{id}`
 *    becomes `{NEXT_PUBLIC_API_BASE_URL}/api/users/{id}` in the browser and
 *    `{API_BASE_URL}/api/users/{id}` on the server. A leading slash produces a doubled one, which
 *    404s.
 * 2. **Every id-scoped path spells out `{id}`.** The id-taking helpers accept only `PathWithId`, so
 *    a missing placeholder is a compile error rather than a request to the wrong URL.
 *
 * Never build a path by string concatenation in a component.
 */
export const API_PATH = {
  COURSE_MANAGEMENT: {
    PUBLICATION: "institute/courses/{id}/publication",
    ANNOUNCEMENTS: "institute/course-announcements",
    ANNOUNCEMENT_LIST: "institute/course-announcements/{id}",
    ANNOUNCEMENT_BY_ID: "institute/course-announcements/{id}",
  },
  LEARNER_COURSES: {
    LIST: "learner/courses",
    ENROLLED: "learner/enrolled-courses",
    DETAIL: "learner/courses/{slug}",
    ENROLL: "learner/courses/{slug}/enroll",
    PLAYBACK: "learner/lectures/{id}/playback",
    DOWNLOAD: "learner/resources/{id}/download",
    PROGRESS: "learner/lectures/{id}/progress",
    LEARNING_PROGRESS: "learner/learning-progress",
  },
  LEARNER_SUBMISSIONS: {
    OVERVIEW: "learner/submissions",
    DETAIL: "learner/submissions/{id}",
    CONTEST_RESULT: "learner/submissions/contests/{id}",
    UPLOAD_URL: "learner/submissions/{id}/upload-url",
    UPLOAD_FILE: "learner/submissions/{id}/upload",
    SUBMIT_ASSIGNMENT: "learner/submissions/{id}/assignment",
    SUBMIT_LAB: "learner/submissions/{id}/lab",
    RUN_LAB_SAMPLE: "learner/submissions/{id}/lab/run-sample",
    DOWNLOAD_ATTEMPT: "learner/submissions/{id}/attempts/{attemptId}/download",
    DOWNLOAD_BRIEF_FILE: "learner/submissions/{id}/brief-files/{fileId}/download",
  },
  INSTITUTE_SUBMISSIONS: {
    LIST: "institute/submissions",
    SUMMARY: "institute/submissions/summary",
    FILTERS: "institute/submissions/filters",
    NEXT: "institute/submissions/next",
    DETAIL: "institute/submissions/{submissionId}",
    GRADE: "institute/submissions/{submissionId}/grade",
    DOWNLOAD_ATTEMPT: "institute/submissions/{submissionId}/attempts/{attemptId}/download",
    DOWNLOAD_BRIEF_FILE: "institute/submissions/{submissionId}/brief-files/{fileId}/download",
  },
  /**
   * Session endpoints — the API's `Auth` group. Admin user management (`users/*`) has no caller
   * here yet; add those paths beside their feature when the Users screen comes back.
   */
  AUTH: {
    /** Handled by this app's own route, not the proxy — see `createAnonymousAuthApi`. */
    LOGIN: "auth/login",
    REFRESH_TOKEN: "auth/refresh",
    PROFILE: "auth/me",
    PROFILE_IMAGE: "auth/me/profile-image",
    CONNECTED_ACCOUNTS: "auth/me/connected-accounts",
    LANGUAGE: "auth/me/language",
    LANGUAGES: "auth/languages",
    NOTIFICATIONS: "auth/me/notifications",
    CHANGE_PASSWORD: "auth/change-password",
    MY_PERMISSIONS: "auth/me/permissions",
    LOGOUT: "auth/logout",
  },

  /**
   * The anonymous registration endpoints on the .NET API.
   *
   * `SEND_CODE` and `VERIFY_CODE` are called by the **browser**, straight to the API on
   * `publicDirectHttp` — they take no bearer and answer plain JSON, so nothing about them needed a
   * server. `REGISTER` is reached only from this app's route handler, because its answer is a token
   * pair and only a server response can put the refresh half in an httpOnly cookie.
   */
  REGISTRATION: {
    SEND_CODE: "auth/verification/send",
    VERIFY_CODE: "auth/verification/verify",
    REGISTER: "auth/register",
    RESET_PASSWORD: "auth/password/reset",
  },

  /**
   * "Continue with Google" on the .NET API. Anonymous like the registration ones, and reached only
   * from this app's own route handler — the callback answers with tokens, and only a server response
   * can put those in an httpOnly cookie.
   */
  GOOGLE: {
    URL: "auth/google/url",
    CALLBACK: "auth/google/callback",
  },

  GITHUB: {
    URL: "auth/github/url",
    CALLBACK: "auth/github/callback",
  },

  /** This app's own Next.js routes. They set the session cookie and return no API envelope. */
  APP: {
    SIGNIN: "auth/signin",
    LOGOUT: "auth/logout",
    CHANGE_PASSWORD: "auth/change-password",

    /**
     * Trades the httpOnly session cookie for a short-lived access token, so everything else the
     * browser does can go straight to the .NET API. GET reads, POST forces a rotation.
     *
     * Fetched by `lib/auth/access-token.ts` directly rather than through a service, because it is
     * what the transports are built ON — routing it through one would be circular.
     */
    TOKEN: "auth/token",

    /**
     * One path, both legs: POST mints an attempt, GET is the address Google redirects back to. The
     * GET half is registered verbatim in the Google Cloud console as `Authentication:Google:
     * RedirectUri`, so this string is not free to rename.
     */
    GOOGLE: "auth/google",
    GITHUB: "auth/github",

    /**
     * The same path as `REGISTRATION.REGISTER`, one base URL down — `routesHttp` resolves it against
     * `/api` and the anonymous transport against `{API_BASE_URL}/api`. The handler is a thin
     * forwarder, so the identical name means one path to follow instead of two to map between.
     *
     * The send and verify handlers that used to sit beside it are **gone**, not moved: the browser
     * calls those two on the .NET API itself now. Adding a forwarder back here needs a reason the
     * browser cannot cover on its own — a cookie to write, a secret to hold.
     */
    REGISTER: "auth/register",
  },

  ONBOARDING: {
    OPTIONS: "onboarding/options",
    /** The signed-in learner's own profile: GET reads it, POST saves the whole form or one step. */
    ME: "onboarding/me",
  },

  COURSES: {
    LIST: "courses",
    UNIVERSITY: "courses/university",
    /** Degree names per education stage — the onboarding course pick-list. */
    BY_STAGE: "courses/by-stage",
    BY_SLUG: "courses/{slug}",
    ADMIN_DETAIL: "courses/admin/{slug}",
  },

  INSTITUTIONS: {
    LIST: "institutions",
    STATES: "institutions/states",
    CITIES: "institutions/cities",
  },

  TECH_ROLES: {
    LIST: "tech-roles",
  },

  CAREER_ROADMAPS: {
    BY_ROLE: "career-roadmaps",
  },

  INSTITUTE_PROGRAMMES: {
    LIST: "institute/programmes",
    BY_ID: "institute/programmes/{id}",
    LOOKUPS: "institute/programmes/lookups",
  },

  INSTITUTE_COURSES: {
    LIST: "institute/courses",
    BY_SLUG: "institute/courses/{slug}",
    BY_ID: "institute/courses/{id}",
    DEPARTMENTS: "institute/departments",
    META: "institute/course-metadata",
    MODULES: "institute/courses/{slug}/modules",
    MODULE_BY_ID: "institute/courses/{slug}/modules/{id}",
    MEDIA_UPLOAD: "institute/media/upload",
    MEDIA_UPLOAD_URL: "institute/media/upload-url",
    MEDIA_CONFIRM: "institute/media/confirm",
    LABS: "institute/courses/{slug}/labs",
    LAB_BY_ID: "institute/courses/{slug}/labs/{id}",
    ASSIGNMENTS: "institute/courses/{slug}/assignments",
    ASSIGNMENT_BY_ID: "institute/courses/{slug}/assignments/{id}",
    RESOURCES: "institute/courses/{slug}/resources",
    RESOURCE_BY_ID: "institute/courses/{slug}/resources/{id}",
    LECTURES: "institute/courses/{slug}/lectures",
    LECTURE_BY_ID: "institute/courses/{slug}/lectures/{id}",
  },

  INSTITUTE_STUDENTS: {
    LIST: "institute/students",
    BATCHES: "institute/students/batches",
    INVITE: "institute/students/invite",
    INVITATION_TEMPLATE: "institute/students/invitation-template",
    UPDATE_ROLL_NUMBER: "institute/students/{id}/roll-number",
    RESEND_INVITE: (id: string) => `institute/students/${id}/resend-invite`,
    REVOKE: (id: string) => `institute/students/${id}/revoke`,
    REMOVE: "institute/students/{id}",
    MOVE_BATCH: (id: string) => `institute/students/${id}/move-batch`,
  },

  ADMIN_LEARNERS: {
    LIST: "admin/learners",
    BATCHES: "admin/learners/batches",
    INVITE: "admin/learners/invite",
    RESEND_INVITE: "admin/learners/{id}/resend-invite",
    REVOKE_INVITE: "admin/learners/{id}/revoke",
    ROLL_NUMBER: "admin/learners/{id}/roll-number",
    BY_ID: "admin/learners/{id}",
    INVITATION_TEMPLATE: "admin/learners/invitation-template",
    CHECK_LEARNERS: "admin/learners/check-learners",
    STATS: "admin/learners/stats",
  },

  COHORTS: {
    LIST: "cohorts",
    LOOKUPS: "cohorts/lookups",
    CHECK_LEARNERS: "cohorts/check-learners",
    BY_ID: "cohorts/{id}",
    STATUS: "cohorts/{id}/status",
    PUBLIC_BY_SLUG: "cohorts/public/{slug}",
    MEMBERS: "cohorts/{cohortId}/members",
    WITHDRAW_MEMBER: "cohorts/{cohortId}/members/{memberId}/withdraw",
    TRANSFER_MEMBER: "cohorts/{cohortId}/members/{memberId}/transfer",
    EXPORT_MEMBERS: "cohorts/{cohortId}/members/export",
    MENTORS: "cohorts/{cohortId}/mentors",
    INSTITUTE_MENTORS: "institute/mentors",
    INVITE_MENTORS: "cohorts/{cohortId}/mentors/invite",
    REMOVE_MENTOR: "cohorts/{cohortId}/mentors/{id}",
  },

  INSTITUTE_CONTESTS: {
    LIST: "institute/contests",
    CHECK_CODE: "institute/contests/check-code",
    INSTITUTIONS: "institute/contest-lookups/institutions",
    PROBLEM_BANK: "institute/contest-lookups/problem-bank",
    BY_SLUG: "institute/contests/{slug}",
    BY_ID: "institute/contests/{id}",
    STATUS: "institute/contests/{slug}/status",
    EXTEND: "institute/contests/{slug}/extend",
    MONITOR: "institute/contests/{slug}/monitor",
    RESOLVE_ALERT: "institute/contests/{slug}/integrity-alerts/{alertId}/resolve",
    ANNOUNCEMENTS: "institute/contests/{slug}/announcements",
    SUBMISSION_SOURCE: "institute/contests/{slug}/submissions/{submissionId}/source",
    EVALUATE_SUBMISSION: "institute/contests/{slug}/submissions/{submissionId}/evaluate",
  },

  CONTESTS: {
    LIST: "contests",
    BY_SLUG: "contests/{slug}",
    JOIN: "contests/{slug}/join",
    RUN: "contests/{slug}/run",
    SUBMIT: "contests/{slug}/submissions",
    SAVE_DRAFTS: "contests/{slug}/drafts",
    FINISH: "contests/{slug}/finish",
    INTEGRITY_EVENT: "contests/{slug}/integrity-events",
    PROCTORING_CHUNK: "contests/{slug}/proctoring/chunks",
    LEADERBOARD: "contests/leaderboard",
    ANALYTICS: "contests/analytics",
  },

  INVITATION: {
    VALIDATE: "auth/invitation/validate",
    ACTIVATE: "auth/invitation/activate",
  },
  INSTITUTE_SETTINGS: {
    ROOT: "institute/settings",
  },

  SKILL_PASSPORTS: {
    ME: "skill-passports/me",
    ME_SKILLS_SYNC: "skill-passports/me/skills/sync",
    ME_SKILL_BY_ID: "skill-passports/me/skills/{id}",
    SKILL_SUGGESTIONS: "skill-passports/skills/suggestions",
    ME_SETTINGS: "skill-passports/me/settings",
    PUBLIC_BY_HANDLE: "skill-passports/public/{handle}",
  },
  INSTITUTE_DASHBOARD: {
    OVERVIEW: "institute-admin/dashboard",
  },
  INSTITUTE_REPORTS: {
    STUDENT_PERFORMANCE: "institute/reports/student-performance",
  },
  ADMIN_INSTITUTES: {
    SUMMARY: "admin/institutes/summary",
    LIST: "admin/institutes",
    STATS: "admin/institutes/stats",
    BY_ID: "admin/institutes/{id}",
    LOGO: "admin/institutes/logo",
    INVITATIONS: "admin/institutes/{id}/invitations",
    RESEND_INVITATION: "admin/institutes/{id}/invitations/{invitationId}/resend",
    REVOKE_INVITATION: "admin/institutes/{id}/invitations/{invitationId}/revoke",
  },
  ADMIN_MENTORS: {
    LIST: "admin/mentors",
    INVITE: "admin/mentors/invite",
    RESEND: "admin/mentors/{id}/resend",
    BY_ID: "admin/mentors/{id}",
  },
  ACTIVITY_LOGS: {
    LIST: "activity-logs",
  },
  CODE_STUDIO: {
    EXECUTE: "code-studio/execute",
    RUN: "code-studio/run",
  },
  NOTIFICATIONS: {
    ME: "notifications/me",
    MARK_READ: "notifications/{id}/read",
    MARK_ALL_READ: "notifications/me/read-all",
  },
} as const;
