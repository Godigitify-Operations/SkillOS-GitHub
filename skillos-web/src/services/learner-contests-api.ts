import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

export type LearnerContestStatus = "ongoing" | "upcoming" | "completed";

export interface LearnerContestCard {
  id: string;
  slug: string;
  code: string;
  title: string;
  subtitle?: string | null;
  status: LearnerContestStatus;
  scope: "private" | "public" | string;
  category: string;
  difficulty?: string;
  durationMinutes: number;
  problemsCount: number;
  participantsCount: number;
  startIso: string;
  endIso?: string | null;
  tags: string[];
  isJoined: boolean;
  hasSubmitted?: boolean;
}

export interface LearnerContestsSummary {
  allCount: number;
  ongoingCount: number;
  upcomingCount: number;
  completedCount: number;
  myContestsCount: number;
  skillOptions: string[];
  difficultyOptions: string[];
}

export interface LearnerContestsPage {
  items: LearnerContestCard[];
  totalCount: number;
  page: number;
  pageSize: number;
  summary: LearnerContestsSummary;
}

export interface ListLearnerContestsParams {
  status?: string;
  search?: string;
  skill?: string;
  difficulty?: string;
  mineOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface JoinContestResponse {
  contestId: string;
  participantId: string;
  slug: string;
  status: string;
  joinedAtUtc: string;
}

export interface LearnerLeaderboardContestOption {
  id: string;
  slug: string;
  title: string;
}

export interface LearnerLeaderboardRow {
  rank: number;
  participantId: string;
  studentName: string;
  rollNumber: string;
  contestId: string;
  contestSlug: string;
  contestTitle: string;
  solvedCount: number;
  penaltySeconds: number;
  totalScore: number;
  isCurrentUser: boolean;
}

export interface LearnerLeaderboardPage {
  rows: LearnerLeaderboardRow[];
  contestOptions: LearnerLeaderboardContestOption[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ListLearnerLeaderboardParams {
  contestId?: string;
  search?: string;
  mineOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface LearnerAnalyticsMonthlyPoint {
  month: string;
  attemptedCount: number;
  averageScorePercent: number;
}

export interface LearnerSkillMastery {
  skill: string;
  accuracyPercent: number;
}

export interface LearnerContestReportRow {
  contestId: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  attemptDateIso: string;
  rank?: number | null;
  participantsCount: number;
  solvedCount: number;
  problemsCount: number;
  scorePercent: number;
  accuracyPercent: number;
  status: string;
}

export interface LearnerContestAnalytics {
  attemptedCount: number;
  inProgressCount: number;
  upcomingCount: number;
  completedCount: number;
  winsCount: number;
  top3Count: number;
  participatedOnlyCount: number;
  totalXp: number;
  averageScorePercent: number;
  bestRankLabel: string;
  bestRankContext: string;
  overallAccuracyPercent: number;
  totalSolvedCount: number;
  totalProblemsCount: number;
  growthPercent: number;
  peakScorePercent: number;
  monthlySeries: LearnerAnalyticsMonthlyPoint[];
  skillMastery: LearnerSkillMastery[];
  recentReports: LearnerContestReportRow[];
}

export interface LearnerContestSyllabusSection {
  title: string;
  subtitle: string;
  problemsCount: number;
  points: number;
}

export interface LearnerContestProblem {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  difficulty: string;
  points: number;
  testCasesCount: number;
  hiddenCasesCount: number;
  tags: string[];
  sampleTestCases?: LearnerContestSampleTestCase[];
}

export interface SubmitContestSolutionPayload {
  problemCode: string;
  language: string;
  sourceCode: string;
  contestId?: string;
}

export interface RunContestSampleCaseResult {
  testCaseId: string;
  title: string;
  passed: boolean;
  verdict: string;
  runtimeMs: number;
  input?: string | null;
  expectedOutput: string;
  actualOutput?: string | null;
  errorOutput?: string | null;
}

export interface RunContestSampleResult {
  verdict: string;
  passedCount: number;
  totalCount: number;
  maxRuntimeMs: number;
  cases: RunContestSampleCaseResult[];
}

export interface LearnerContestDetail {
  id: string;
  slug: string;
  code: string;
  title: string;
  subtitle?: string | null;
  seriesName?: string | null;
  guidelines?: string | null;
  category: string;
  categoryLabel: string;
  competencyTier: string;
  scope: string;
  status: LearnerContestStatus;
  durationMinutes: number;
  problemsCount: number;
  totalPoints: number;
  participantsCount: number;
  startIso: string;
  endIso?: string | null;
  languages: string[];
  domains: string[];
  syllabusSections: LearnerContestSyllabusSection[];
  isJoined: boolean;
  autoIssueCertificate: boolean;
  completionBenchmark: number;
  tabSwitchLimit: number;
  fullScreenEnforcement: boolean;
  disableClipboard: boolean;
  proctoringPreset: string;
  flexibleStartWindow: boolean;
  gracePeriodEnabled: boolean;
  problems?: LearnerContestProblem[];
  hasSubmitted?: boolean;
}

export interface GetLearnerContestAnalyticsParams {
  range?: string;
  skillTrack?: string;
}

export interface LearnerContestSampleTestCase {
  id: string;
  title: string;
  input?: string | null;
  expectedOutput: string;
  pointsWeight: number;
}

export interface LearnerContestProblemDetail {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  difficulty: string;
  points: number;
  tags: string[];
  testCasesCount: number;
  hiddenCasesCount: number;
  sampleTestCases: LearnerContestSampleTestCase[];
}

export function createLearnerContestsApi(http: Http) {
  return {
    list: (params: ListLearnerContestsParams = {}, signal?: AbortSignal) =>
      http.get<LearnerContestsPage>(
        API_PATH.CONTESTS.LIST,
        {
          status: params.status && params.status !== "all" ? params.status : undefined,
          search: params.search?.trim() || undefined,
          skill: params.skill && params.skill !== "all" ? params.skill : undefined,
          difficulty: params.difficulty && params.difficulty !== "all" ? params.difficulty : undefined,
          mineOnly: params.mineOnly ? true : undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 18,
        },
        signal,
      ),

    getBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<LearnerContestDetail>(
        API_PATH.CONTESTS.BY_SLUG.replace("{slug}", encodeURIComponent(slug)),
        undefined,
        signal,
      ),

    join: (slug: string, contestId?: string) => {
      const basePath = API_PATH.CONTESTS.JOIN.replace("{slug}", encodeURIComponent(slug));
      const path = contestId ? `${basePath}?contestId=${encodeURIComponent(contestId)}` : basePath;
      return http.post<JoinContestResponse>(path, {});
    },

    runSample: (slug: string, payload: SubmitContestSolutionPayload) => {
      const basePath = API_PATH.CONTESTS.RUN.replace("{slug}", encodeURIComponent(slug));
      return http.post<RunContestSampleResult>(basePath, payload);
    },

    submitSolution: (slug: string, payload: SubmitContestSolutionPayload) => {
      const basePath = API_PATH.CONTESTS.SUBMIT.replace("{slug}", encodeURIComponent(slug));
      return http.post<unknown>(basePath, payload);
    },

    leaderboard: (params: ListLearnerLeaderboardParams = {}, signal?: AbortSignal) =>
      http.get<LearnerLeaderboardPage>(
        API_PATH.CONTESTS.LEADERBOARD,
        {
          contestId: params.contestId && params.contestId !== "all" ? params.contestId : undefined,
          search: params.search?.trim() || undefined,
          mineOnly: params.mineOnly ? true : undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 100,
        },
        signal,
      ),

    analytics: (params: GetLearnerContestAnalyticsParams = {}, signal?: AbortSignal) =>
      http.get<LearnerContestAnalytics>(
        API_PATH.CONTESTS.ANALYTICS,
        {
          range: params.range || undefined,
          skillTrack: params.skillTrack && params.skillTrack !== "all" ? params.skillTrack : undefined,
        },
        signal,
      ),
  };
}
