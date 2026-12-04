export type ContestStatus = "live" | "upcoming" | "draft" | "ended";

export type ContestCategory = "sprint" | "exam" | "hackathon" | "lab" | "sql" | "placement";

export type ScoringModel = "ioi" | "icpc";

export type RuntimeLanguageOption = "python" | "cpp" | "java" | "typescript" | "rust" | "go";

export interface ContestProblemConfig {
  id: string;
  code: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  points: number;
  testCasesCount: number;
  hiddenCasesCount: number;
  tags: string[];
  solvedCount: number;
  attemptsCount: number;
}

export interface InstituteContest {
  id: string;
  slug: string;
  code: string;
  title: string;
  category: ContestCategory;
  categoryLabel: string;
  cohortName: string;
  batchDetail: string;
  enrolledCount: number;
  activeCount: number;
  problemsCount: number;
  totalPoints: number;
  durationMinutes: number;
  scheduleSummary: string;
  startIso: string;
  status: ContestStatus;
  proctoringPreset: string;
  integrityPercent: number | null;
  flaggedCount: number;
  submissionsCount: number;
  acceptanceRate: number;
  scoringModel: ScoringModel;
  languages: RuntimeLanguageOption[];
  virtualReplay: boolean;
  freezeLeaderboardMinutes: number;
  tabSwitchLimit: number;
  disableClipboard: boolean;
  winnowingScan: boolean;
  linkedCourseLabel?: string;
  problems: ContestProblemConfig[];
}

export interface ProblemCellScore {
  problemCode: string;
  points: number | null;
  maxPoints: number;
  minutesElapsed?: number;
  attempts: number;
  verdict: "ac" | "partial" | "wa" | "tle" | "none";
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

export interface ContestSubmissionRow {
  id: string;
  submittedAt: string;
  studentName: string;
  rollNumber: string;
  problemCode: string;
  problemTitle: string;
  language: string;
  verdict: "Accepted" | "Partial" | "Wrong Answer" | "Time Limit Exceeded";
  score: number;
  runtimeMs: number;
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
