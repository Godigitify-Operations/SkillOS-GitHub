/**
 * Every query key in one place.
 *
 * TanStack Query caches by key, and invalidation matches by key PREFIX. Keeping the keys
 * hierarchical means one `invalidateQueries` call can refresh a whole family — every page of a list
 * regardless of its filters, say, which is what you want after a create or a delete. Scattering
 * inline array literals through components is how caches go stale in ways nobody can trace.
 *
 * The shape a feature should follow, so the prefixes actually nest:
 *
 *   users: {
 *     all:     ()             => ["users"] as const,
 *     lists:   ()             => [...queryKeys.users.all(), "list"] as const,
 *     list:    (p: Params)    => [...queryKeys.users.lists(), p] as const,
 *     details: ()             => [...queryKeys.users.all(), "detail"] as const,
 *     detail:  (id: string)   => [...queryKeys.users.details(), id] as const,
 *   }
 *
 * Note `list` takes the params object and spreads the parent — that is what makes
 * `invalidateQueries({ queryKey: queryKeys.users.lists() })` match every page at once.
 */
import type { ListQueryParams } from "@/services/types/common-types";
import type { UniversityCoursesQueryParams } from "@/services/courses-api";
import type { InstituteCoursesQueryParams } from "@/services/institute-courses-api";
import type { ProgrammesQueryParams } from "@/services/programmes-api";
import type {
  GetInstituteSubmissionFiltersParams,
  GetInstituteSubmissionsParams,
  GetInstituteSubmissionsSummaryParams,
  GetNextInstituteSubmissionParams,
} from "@/services/types/institute-submissions";

export const queryKeys = {
  me: {
    permissions: () => ["me", "permissions"] as const,
    profile: () => ["me", "profile"] as const,
    notifications: () => ["me", "notifications"] as const,
    languages: () => ["me", "languages"] as const,
  },
  onboarding: {
    all: () => ["onboarding"] as const,
    options: () => [...queryKeys.onboarding.all(), "options"] as const,
    profile: () => ["onboarding", "profile"] as const,
  },
  institutions: {
    all: () => ["institutions"] as const,
    search: (q?: string) => [...queryKeys.institutions.all(), "search", q ?? ""] as const,
    states: () => [...queryKeys.institutions.all(), "states"] as const,
    cities: (state?: string, q?: string) =>
      [...queryKeys.institutions.all(), "cities", state ?? "", q ?? ""] as const,
  },
  techRoles: {
    all: () => ["tech-roles"] as const,
  },
  careerRoadmaps: {
    all: () => ["career-roadmaps"] as const,
    byRole: (role?: string) => [...queryKeys.careerRoadmaps.all(), role?.trim().toLowerCase() || "default"] as const,
  },
  courses: {
    all: () => ["courses"] as const,
    lists: () => [...queryKeys.courses.all(), "list"] as const,
    list: (params: ListQueryParams = {}) => [...queryKeys.courses.lists(), params] as const,
    universities: () => [...queryKeys.courses.all(), "university"] as const,
    university: (params: UniversityCoursesQueryParams = {}) =>
      [...queryKeys.courses.universities(), params] as const,
    details: () => [...queryKeys.courses.all(), "detail"] as const,
    detail: (slug: string) => [...queryKeys.courses.details(), slug] as const,
    adminDetail: (slug: string) => [...queryKeys.courses.details(), "admin", slug] as const,
    byStage: (stage?: string) => [...queryKeys.courses.all(), "by-stage", stage ?? "all"] as const,
  },
  instituteCourses: {
    all: () => ["institute-courses"] as const,
    lists: () => [...queryKeys.instituteCourses.all(), "list"] as const,
    list: (params: InstituteCoursesQueryParams = {}) =>
      [...queryKeys.instituteCourses.lists(), params] as const,
    departments: (universityId?: string) =>
      [...queryKeys.instituteCourses.all(), "departments", universityId ?? "all"] as const,
    meta: () => [...queryKeys.instituteCourses.all(), "meta"] as const,
    details: () => [...queryKeys.instituteCourses.all(), "detail"] as const,
    detail: (slug: string) => [...queryKeys.instituteCourses.details(), slug] as const,
    announcements: (mappingId: string) =>
      [...queryKeys.instituteCourses.all(), "announcements", mappingId] as const,
  },
  instituteStudents: {
    all: () => ["institute-students"] as const,
    batches: () => [...queryKeys.instituteStudents.all(), "batches"] as const,
    list: (params?: Record<string, unknown>) => [...queryKeys.instituteStudents.all(), "list", params] as const,
  },
  adminLearners: {
    all: () => ["admin-learners"] as const,
    batches: (universityId?: string) => [...queryKeys.adminLearners.all(), "batches", universityId] as const,
    stats: () => [...queryKeys.adminLearners.all(), "stats"] as const,
    list: (params?: Record<string, unknown>) => [...queryKeys.adminLearners.all(), "list", params] as const,
    checkLearners: (universityId: string, emailsKey: string) =>
      [...queryKeys.adminLearners.all(), "check-learners", universityId, emailsKey] as const,
  },
  cohorts: {
    all: () => ["cohorts"] as const,
    list: (params?: Record<string, unknown>) => [...queryKeys.cohorts.all(), "list", params] as const,
    lookups: () => [...queryKeys.cohorts.all(), "lookups"] as const,
    checkLearners: (emailsKey: string) => [...queryKeys.cohorts.all(), "check-learners", emailsKey] as const,
    detail: (id: string) => [...queryKeys.cohorts.all(), "detail", id] as const,
    publicBySlug: (slug: string) => [...queryKeys.cohorts.all(), "public", slug] as const,
    members: (cohortId: string, params?: Record<string, unknown>) =>
      params !== undefined
        ? ([...queryKeys.cohorts.all(), "members", cohortId, params] as const)
        : ([...queryKeys.cohorts.all(), "members", cohortId] as const),
    mentors: (cohortId: string) => [...queryKeys.cohorts.all(), "mentors", cohortId] as const,
    instituteMentors: (params?: Record<string, unknown>) =>
      [...queryKeys.cohorts.all(), "institute-mentors", params] as const,
  },
  instituteContests: {
    all: () => ["institute-contests"] as const,
    lists: () => [...queryKeys.instituteContests.all(), "list"] as const,
    list: (params?: Record<string, unknown>) => [...queryKeys.instituteContests.lists(), params] as const,
    details: () => [...queryKeys.instituteContests.all(), "detail"] as const,
    detail: (slug: string, contestId?: string) =>
      [...queryKeys.instituteContests.details(), slug, contestId ?? ""] as const,
    monitor: (slug: string, contestId?: string) =>
      [...queryKeys.instituteContests.all(), "monitor", slug, contestId ?? ""] as const,
    institutions: () => [...queryKeys.instituteContests.all(), "institutions"] as const,
    problemBank: (universityId?: string | null) =>
      [...queryKeys.instituteContests.all(), "problem-bank", universityId ?? "all"] as const,
    submissionSource: (slug: string, submissionId: string, contestId?: string) =>
      [...queryKeys.instituteContests.monitor(slug, contestId), "source", submissionId] as const,
  },
  invitation: {
    validate: (token: string) => ["invitation", "validate", token] as const,
  },
  skillPassports: {
    all: () => ["skill-passports"] as const,
    me: () => [...queryKeys.skillPassports.all(), "me"] as const,
    suggestionsAll: () => [...queryKeys.skillPassports.all(), "suggestions"] as const,
    suggestions: (q: string, category?: string) =>
      [...queryKeys.skillPassports.suggestionsAll(), q, category ?? "all"] as const,
  },
  programmes: {
    all: () => ["programmes"] as const,
    lists: () => [...queryKeys.programmes.all(), "list"] as const,
    list: (params: ProgrammesQueryParams = {}) =>
      [...queryKeys.programmes.lists(), params] as const,
    details: () => [...queryKeys.programmes.all(), "detail"] as const,
    detail: (id: number) => [...queryKeys.programmes.details(), id] as const,
    lookups: () => [...queryKeys.programmes.all(), "lookups"] as const,
  },
  learnerContests: {
    all: () => ["learner-contests"] as const,
    list: (params?: object) =>
      [...queryKeys.learnerContests.all(), "list", params] as const,
    detail: (slug: string) =>
      [...queryKeys.learnerContests.all(), "detail", slug] as const,
    leaderboard: (params?: object) =>
      [...queryKeys.learnerContests.all(), "leaderboard", params] as const,
    analytics: (params?: object) =>
      [...queryKeys.learnerContests.all(), "analytics", params] as const,
  },
  learnerSubmissions: {
    all: () => ["learner-submissions"] as const,
    overview: () => [...queryKeys.learnerSubmissions.all(), "overview"] as const,
    detail: (id: string) => [...queryKeys.learnerSubmissions.all(), "detail", id] as const,
    contestResult: (contestId: string) =>
      [...queryKeys.learnerSubmissions.all(), "contest", contestId] as const,
  },
  learnerCourses: {
    all: () => ["learner-courses"] as const,
    lists: () => [...queryKeys.learnerCourses.all(), "list"] as const,
    list: (params: UniversityCoursesQueryParams = {}) =>
      [...queryKeys.learnerCourses.lists(), params] as const,
    enrolled: () => [...queryKeys.learnerCourses.all(), "enrolled"] as const,
    learningProgress: () => [...queryKeys.learnerCourses.all(), "learning-progress"] as const,
  },
  courseLearning: {
    all: () => ["course-learning"] as const,
    detail: (courseId: string) => [...queryKeys.courseLearning.all(), "detail", courseId] as const,
    playback: (lessonId: string) => [...queryKeys.courseLearning.all(), "playback", lessonId] as const,
  },
  instituteDashboard: {
    all: () => ["institute-dashboard"] as const,
    overview: () => [...queryKeys.instituteDashboard.all(), "overview"] as const,
  },
  instituteReports: {
    all: () => ["institute-reports"] as const,
    studentPerformance: () => [...queryKeys.instituteReports.all(), "student-performance"] as const,
  },
  instituteSubmissions: {
    all: () => ["institute-submissions"] as const,
    lists: () => [...queryKeys.instituteSubmissions.all(), "list"] as const,
    list: (params: GetInstituteSubmissionsParams = {}) =>
      [...queryKeys.instituteSubmissions.lists(), params] as const,
    summaries: () => [...queryKeys.instituteSubmissions.all(), "summary"] as const,
    summary: (params: GetInstituteSubmissionsSummaryParams = {}) =>
      [...queryKeys.instituteSubmissions.summaries(), params] as const,
    filters: (kind: GetInstituteSubmissionFiltersParams["kind"], params: Omit<GetInstituteSubmissionFiltersParams, "kind"> = {}) =>
      [...queryKeys.instituteSubmissions.all(), "filters", kind, params] as const,
    next: (params: GetNextInstituteSubmissionParams = {}) =>
      [...queryKeys.instituteSubmissions.all(), "next", params] as const,
    details: () => [...queryKeys.instituteSubmissions.all(), "detail"] as const,
    detail: (id: string) => [...queryKeys.instituteSubmissions.details(), id] as const,
  },
  adminInstitutes: {
    all: () => ["admin-institutes"] as const,
    summary: () => [...queryKeys.adminInstitutes.all(), "summary"] as const,
    stats: () => [...queryKeys.adminInstitutes.all(), "stats"] as const,
    list: (params: Record<string, unknown> = {}) => [...queryKeys.adminInstitutes.all(), "list", params] as const,
    detail: (id: string) => [...queryKeys.adminInstitutes.all(), "detail", id] as const,
  },
  adminMentors: {
    all: () => ["admin-mentors"] as const,
    list: (params: Record<string, unknown> = {}) => [...queryKeys.adminMentors.all(), "list", params] as const,
  },
  activityLogs: {
    all: () => ["activity-logs"] as const,
    list: (params: { page?: number; pageSize?: number } = {}) =>
      [...queryKeys.activityLogs.all(), "list", params] as const,
  },
  notifications: {
    all: () => ["notifications"] as const,
    list: (params: { page?: number; pageSize?: number; unreadOnly?: boolean } = {}) =>
      [...queryKeys.notifications.all(), "list", params] as const,
  },
} as const;
