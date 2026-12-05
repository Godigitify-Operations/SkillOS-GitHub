import type { Http } from "@/api/core/http";
import type {
  ContestCategory,
  ContestProblemConfig,
  ContestStatus,
  InstituteContest,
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
  search?: string;
}

export function createInstituteContestsApi(http: Http) {
  return {
    list: (params: ListInstituteContestsParams = {}, signal?: AbortSignal) =>
      http.get<InstituteContest[]>(
        API_PATH.INSTITUTE_CONTESTS.LIST,
        {
          status: params.status || undefined,
          category: params.category || undefined,
          search: params.search?.trim() || undefined,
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
  };
}
