import type { Http } from "@/api/core/http";
import type {
  ContestAnnouncement,
  ContestCategory,
  ContestEvaluatedVerdict,
  ContestIntegrityAlert,
  ContestMonitorData,
  ContestProblemConfig,
  ContestProblemTestCaseConfig,
  ContestStatus,
  ContestSubmissionRow,
  InstituteContest,
  InstituteContestsPage,
  ScoringModel,
} from "@/features/institute-contests/types/contest";
import { API_PATH } from "./apipath";

export interface CreateInstituteContestPayload {
  slug: string;
  code: string;
  title: string;
  subtitle?: string | null;
  seriesName?: string | null;
  guidelines?: string | null;
  category: ContestCategory;
  competencyTier: string;
  scope: "private" | "public";
  domains: string[];
  environments: string[];
  cohortIds: string[];
  universityId?: string | null;
  programmeCourseId?: string | null;
  linkedCourseLabel?: string | null;
  status: "draft" | "upcoming" | "live";
  startAtUtc: string;
  endAtUtc?: string | null;
  flexibleStartWindow: boolean;
  durationMinutes: number;
  sessionType: string;
  gracePeriodEnabled: boolean;
  languages: string[];
  fullScreenEnforcement: boolean;
  tabSwitchMonitor: boolean;
  tabSwitchLimit: number;
  aiPlagiarismScan: boolean;
  clipboardLock: boolean;
  partialCreditEvaluation: boolean;
  scoringStyle: "icpc" | "accuracy" | "passfail";
  scoringModel: ScoringModel;
  realTimeLeaderboard: boolean;
  freezeLeaderboardMinutes: number;
  anonymousHandles: boolean;
  autoIssueCertificate: boolean;
  completionBenchmark: number;
  virtualReplay: boolean;
  problems: Array<
    Pick<
      ContestProblemConfig,
      "code" | "title" | "difficulty" | "points" | "testCasesCount" | "hiddenCasesCount" | "tags"
    > & {
      setupSql?: string | null;
      runnerTemplateOverrides?: Record<string, string> | null;
      functionSignature?: ContestProblemConfig["functionSignature"];
      description?: string | null;
      testCases: Array<Omit<ContestProblemTestCaseConfig, "id">>;
    }
  >;
}

export type UpdateInstituteContestPayload = Omit<
  CreateInstituteContestPayload,
  "slug" | "code" | "status"
> & {
  status: ContestStatus;
};

export interface ContestInstitutionCohortOption {
  id: string;
  name: string;
  code: string;
  studentCount: number;
}

export interface ContestInstitutionOption {
  id: string;
  name: string;
  slug: string;
  cohorts: ContestInstitutionCohortOption[];
}

export interface ContestInstitutionsLookup {
  institutions: ContestInstitutionOption[];
  globalLearnerCount: number;
}

export interface ContestProblemBankItem {
  id: string;
  code: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  points: number;
  testCasesCount: number;
  hiddenCasesCount: number;
  tags: string[];
}

export interface ListInstituteContestsParams {
  status?: string;
  category?: string;
  cohort?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  /** `newest` (default): most recently created first. `startAt`: soonest start first. */
  sort?: "newest" | "startAt";
}

function withContestId(path: string, contestId?: string): string {
  if (!contestId) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}contestId=${encodeURIComponent(contestId)}`;
}

export function createInstituteContestsApi(http: Http) {
  return {
    list: (params: ListInstituteContestsParams = {}, signal?: AbortSignal) =>
      http.get<InstituteContestsPage>(
        API_PATH.INSTITUTE_CONTESTS.LIST,
        {
          status: params.status || undefined,
          category: params.category || undefined,
          cohort: params.cohort || undefined,
          search: params.search?.trim() || undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 100,
          sort: params.sort,
        },
        signal,
      ),

    getBySlug: (slug: string, contestId?: string, signal?: AbortSignal) =>
      http.get<InstituteContest>(
        API_PATH.INSTITUTE_CONTESTS.BY_SLUG.replace("{slug}", encodeURIComponent(slug)),
        contestId ? { contestId } : undefined,
        signal,
      ),

    create: (payload: CreateInstituteContestPayload) =>
      http.post<InstituteContest>(API_PATH.INSTITUTE_CONTESTS.LIST, payload),

    update: (slug: string, payload: UpdateInstituteContestPayload, contestId?: string) =>
      http.put<InstituteContest>(
        withContestId(
          API_PATH.INSTITUTE_CONTESTS.BY_SLUG.replace("{slug}", encodeURIComponent(slug)),
          contestId,
        ),
        payload,
      ),

    updateStatus: (slug: string, status: ContestStatus, contestId?: string) =>
      http.put<InstituteContest>(
        withContestId(
          API_PATH.INSTITUTE_CONTESTS.STATUS.replace("{slug}", encodeURIComponent(slug)),
          contestId,
        ),
        { status },
      ),

    extendDuration: (slug: string, extraMinutes: number, contestId?: string) =>
      http.post<InstituteContest>(
        withContestId(
          API_PATH.INSTITUTE_CONTESTS.EXTEND.replace("{slug}", encodeURIComponent(slug)),
          contestId,
        ),
        { extraMinutes },
      ),

    delete: (slug: string, contestId?: string) =>
      http.del(
        API_PATH.INSTITUTE_CONTESTS.BY_ID,
        encodeURIComponent(slug),
        contestId ? { contestId } : undefined,
      ),

    getMonitor: (slug: string, contestId?: string, signal?: AbortSignal) =>
      http.get<ContestMonitorData>(
        API_PATH.INSTITUTE_CONTESTS.MONITOR.replace("{slug}", encodeURIComponent(slug)),
        contestId ? { contestId } : undefined,
        signal,
      ),

    resolveIntegrityAlert: (
      slug: string,
      alertId: string,
      resolved?: boolean,
      contestId?: string,
      approved?: boolean,
    ) =>
      http.post<ContestIntegrityAlert>(
        withContestId(
          API_PATH.INSTITUTE_CONTESTS.RESOLVE_ALERT
            .replace("{slug}", encodeURIComponent(slug))
            .replace("{alertId}", encodeURIComponent(alertId)),
          contestId,
        ),
        {
          ...(resolved !== undefined ? { resolved } : {}),
          ...(approved !== undefined ? { approved } : {}),
        },
      ),

    sendAnnouncement: (slug: string, message: string, contestId?: string) =>
      http.post<ContestAnnouncement>(
        withContestId(
          API_PATH.INSTITUTE_CONTESTS.ANNOUNCEMENTS.replace("{slug}", encodeURIComponent(slug)),
          contestId,
        ),
        { message },
      ),

    getSubmissionSource: (slug: string, submissionId: string, contestId?: string, signal?: AbortSignal) =>
      http.get<{ submissionId: string; sourceCode: string }>(
        API_PATH.INSTITUTE_CONTESTS.SUBMISSION_SOURCE
          .replace("{slug}", encodeURIComponent(slug))
          .replace("{submissionId}", encodeURIComponent(submissionId)),
        contestId ? { contestId } : undefined,
        signal,
      ),

    evaluateSubmission: (
      slug: string,
      submissionId: string,
      payload: {
        verdict: ContestEvaluatedVerdict;
        score: number;
        runtimeMs: number;
      },
      contestId?: string,
    ) =>
      http.post<ContestSubmissionRow>(
        withContestId(
          API_PATH.INSTITUTE_CONTESTS.EVALUATE_SUBMISSION
            .replace("{slug}", encodeURIComponent(slug))
            .replace("{submissionId}", encodeURIComponent(submissionId)),
          contestId,
        ),
        payload,
      ),

    listInstitutions: (signal?: AbortSignal) =>
      http.get<ContestInstitutionsLookup>(
        API_PATH.INSTITUTE_CONTESTS.INSTITUTIONS,
        undefined,
        signal,
      ),

    listProblemBank: (universityId?: string | null, signal?: AbortSignal) =>
      http.get<ContestProblemBankItem[]>(
        API_PATH.INSTITUTE_CONTESTS.PROBLEM_BANK,
        universityId ? { universityId } : undefined,
        signal,
      ),

    checkCode: (code: string, universityId?: string | null, excludeId?: string | null) =>
      http.get<{ available: boolean }>(
        API_PATH.INSTITUTE_CONTESTS.CHECK_CODE,
        {
          code,
          ...(universityId ? { universityId } : {}),
          ...(excludeId ? { excludeId } : {}),
        },
      ),
  };
}
