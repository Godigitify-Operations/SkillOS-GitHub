export type ContestStatus = "live" | "upcoming" | "draft" | "ended";

export type ContestCategory = "sprint" | "exam" | "hackathon" | "lab" | "sql" | "placement";

export type ScoringModel = "ioi" | "icpc";

export type RuntimeLanguageOption = "python" | "cpp" | "java" | "javascript" | "typescript" | "rust" | "go";

export interface ContestProblemTestCaseConfig {
  id: string;
  title: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  pointsWeight: number;
}

export interface ProblemFunctionParameterConfig {
  name: string;
  type: string;
}

export interface ProblemFunctionSignatureConfig {
  functionName: string;
  returnType: string;
  parameters: ProblemFunctionParameterConfig[];
}

export interface ContestProblemConfig {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  difficulty: "Easy" | "Medium" | "Hard";
  points: number;
  testCasesCount: number;
  hiddenCasesCount: number;
  setupSql?: string | null;
  runnerTemplateOverrides?: Record<string, string> | null;
  functionSignature?: ProblemFunctionSignatureConfig | null;
  testCases?: ContestProblemTestCaseConfig[];
  tags: string[];
  solvedCount: number;
  attemptsCount: number;
}

export interface InstituteContestCohort {
  id: string;
  name: string;
}

export interface InstituteContest {
  id: string;
  slug: string;
  code: string;
  title: string;
  subtitle?: string | null;
  seriesName?: string | null;
  guidelines?: string | null;
  category: ContestCategory;
  categoryLabel: string;
  competencyTier?: string;
  scope?: string;
  domains?: string[];
  environments?: string[];
  cohortName: string;
  batchDetail: string;
  cohorts?: InstituteContestCohort[];
  enrolledCount: number;
  activeCount: number;
  problemsCount: number;
  totalPoints: number;
  durationMinutes: number;
  scheduleSummary: string;
  startIso: string;
  endIso?: string | null;
  flexibleStartWindow?: boolean;
  sessionType?: string;
  gracePeriodEnabled?: boolean;
  status: ContestStatus;
  proctoringPreset: string;
  integrityPercent: number | null;
  flaggedCount: number;
  submissionsCount: number;
  acceptanceRate: number;
  scoringStyle?: string;
  scoringModel: ScoringModel;
  languages: RuntimeLanguageOption[];
  virtualReplay: boolean;
  realTimeLeaderboard?: boolean;
  freezeLeaderboardMinutes: number;
  anonymousHandles?: boolean;
  tabSwitchLimit: number;
  fullScreenEnforcement?: boolean;
  disableClipboard: boolean;
  winnowingScan: boolean;
  partialCreditEvaluation?: boolean;
  autoIssueCertificate?: boolean;
  completionBenchmark?: number;
  programmeCourseId?: string | null;
  linkedCourseLabel?: string;
  universityId?: string | null;
  problems: ContestProblemConfig[];
}

export interface ProblemCellScore {
  problemCode: string;
  points: number | null;
  maxPoints: number;
  minutesElapsed?: number;
  attempts: number;
  verdict: "ac" | "partial" | "wa" | "tle" | "pending" | "none";
}

export interface ContestLeaderboardRow {
  id: string;
  rank: number;
  studentName: string;
  initials: string;
  rollNumber: string;
  section: string;
  totalScore: number;
  maxScore: number;
  penaltyTime: string;
  problemCells: ProblemCellScore[];
  tabSwitches: number;
  integrityNote: string;
}

export type ContestEvaluatedVerdict =
  | "Accepted"
  | "Partial"
  | "Wrong Answer"
  | "Time Limit Exceeded"
  | "Memory Limit Exceeded"
  | "Compilation Error"
  | "Runtime Error";

export type ContestSubmissionVerdict = ContestEvaluatedVerdict | "Pending";

export interface ContestSubmissionRow {
  id: string;
  submittedAt: string;
  studentName: string;
  rollNumber: string;
  problemCode: string;
  problemTitle: string;
  language: string;
  verdict: ContestSubmissionVerdict;
  score: number;
  runtimeMs: number;
  sourceCode?: string | null;
}

export interface ContestIntegrityAlert {
  id: string;
  detectedAt: string;
  studentName: string;
  rollNumber: string;
  severity: "warning" | "high";
  signal: string;
  detail: string;
  resolved: boolean;
}

export interface ContestCancelledParticipant {
  participantId: string;
  alertId: string | null;
  studentName: string;
  rollNumber: string;
  cancellationReason: string;
  cancelledAt: string;
  reviewStatus: "pending" | "rejected" | string;
}

export interface ContestAnnouncement {
  id: string;
  message: string;
  sentAt: string;
}

export interface ContestEnrolledStudent {
  id: string;
  fullName: string;
  email: string;
  rollNumber: string;
  cohortName: string;
  status: string;
  hasCheckedIn: boolean;
}

export interface ContestMonitorData {
  contest: InstituteContest;
  leaderboardRows: ContestLeaderboardRow[];
  submissions: ContestSubmissionRow[];
  integrityAlerts: ContestIntegrityAlert[];
  cancelledParticipants: ContestCancelledParticipant[];
  announcements: ContestAnnouncement[];
  enrolledStudents: ContestEnrolledStudent[];
}

export interface InstituteContestsSummary {
  totalAll: number;
  liveCount: number;
  upcomingCount: number;
  draftCount: number;
  endedCount: number;
  liveParticipants: number;
  totalEnrolled: number;
  avgIntegrity: number;
  nextUpcomingTitle: string | null;
  cohortOptions: string[];
}

export interface InstituteContestsPage {
  items: InstituteContest[];
  totalCount: number;
  page: number;
  pageSize: number;
  summary: InstituteContestsSummary;
}
