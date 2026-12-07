import type { Http } from "@/api/core/http";
import type {
  ContestAnnouncement,
  ContestCategory,
  ContestIntegrityAlert,
  ContestMonitorData,
  ContestProblemConfig,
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
    >
  >;
}

export interface ListInstituteContestsParams {
  status?: string;
  category?: string;
  cohort?: string;
  search?: string;
  page?: number;
  pageSize?: number;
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
        },
        signal,
      ),

    getBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<InstituteContest>(
        API_PATH.INSTITUTE_CONTESTS.BY_SLUG.replace("{slug}", encodeURIComponent(slug)),
        undefined,
        signal,
      ),

    create: (payload: CreateInstituteContestPayload) =>
      http.post<InstituteContest>(API_PATH.INSTITUTE_CONTESTS.LIST, payload),

    updateStatus: (slug: string, status: ContestStatus) =>
      http.put<InstituteContest>(
        API_PATH.INSTITUTE_CONTESTS.STATUS.replace("{slug}", encodeURIComponent(slug)),
        { status },
      ),

    extendDuration: (slug: string, extraMinutes: number) =>
      http.post<InstituteContest>(
        API_PATH.INSTITUTE_CONTESTS.EXTEND.replace("{slug}", encodeURIComponent(slug)),
        { extraMinutes },
      ),

    delete: (slug: string) =>
      http.del(API_PATH.INSTITUTE_CONTESTS.BY_ID, encodeURIComponent(slug)),

    getMonitor: (slug: string, signal?: AbortSignal) =>
      http.get<ContestMonitorData>(
        API_PATH.INSTITUTE_CONTESTS.MONITOR.replace("{slug}", encodeURIComponent(slug)),
        undefined,
        signal,
      ),

    resolveIntegrityAlert: (slug: string, alertId: string, resolved?: boolean) =>
      http.post<ContestIntegrityAlert>(
        API_PATH.INSTITUTE_CONTESTS.RESOLVE_ALERT
          .replace("{slug}", encodeURIComponent(slug))
          .replace("{alertId}", encodeURIComponent(alertId)),
        resolved === undefined ? {} : { resolved },
      ),

    sendAnnouncement: (slug: string, message: string) =>
      http.post<ContestAnnouncement>(
        API_PATH.INSTITUTE_CONTESTS.ANNOUNCEMENTS.replace("{slug}", encodeURIComponent(slug)),
        { message },
      ),

    getSubmissionSource: (slug: string, submissionId: string, signal?: AbortSignal) =>
      http.get<{ submissionId: string; sourceCode: string }>(
        API_PATH.INSTITUTE_CONTESTS.SUBMISSION_SOURCE
          .replace("{slug}", encodeURIComponent(slug))
          .replace("{submissionId}", encodeURIComponent(submissionId)),
        undefined,
        signal,
      ),

    evaluateSubmission: (
      slug: string,
      submissionId: string,
      payload: {
        verdict: "Accepted" | "Partial" | "Wrong Answer" | "Time Limit Exceeded";
        score: number;
        runtimeMs: number;
      },
    ) =>
      http.post<ContestSubmissionRow>(
        API_PATH.INSTITUTE_CONTESTS.EVALUATE_SUBMISSION
          .replace("{slug}", encodeURIComponent(slug))
          .replace("{submissionId}", encodeURIComponent(submissionId)),
        payload,
      ),
  };
}
