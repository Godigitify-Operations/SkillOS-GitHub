/**
 * The learner's view of their own lab and assignment work.
 *
 * Shaped like the API this screen calls: the server returns facts (dates, counts, scores)
 * and the client turns them into display labels (see `features/submissions/utils/submission-format.ts`).
 */

export type SubmissionKind = "lab" | "assignment" | "contest";

/** Where an item stands for this learner. Drives the board columns. */
export type SubmissionStatus = "overdue" | "todo" | "awaiting" | "graded";

export interface SubmissionCourse {
  id: string;
  code: string;
  name: string;
  /** Accent colour used for the course badge, dots and progress bars. */
  color: string;
  instructor: string;
  labsPassed: number;
  labsTotal: number;
  assignmentsDone: number;
  assignmentsTotal: number;
  /** Average of graded work, 0–100; null until something is graded. */
  gradedAveragePct: number | null;
  /** Share of the course's labs and assignments completed, 0–100. */
  progressPct: number;
}

export interface SubmissionAttention {
  tone: "red" | "amber" | "purple";
  /** Why this item needs the learner now — written by the server (or the AI insight). */
  note: string;
}

export interface SubmissionItem {
  id: string;
  code: string;
  title: string;
  courseId: string;
  /** Module label, e.g. "Module 2 · Arrays & strings". */
  module: string;
  kind: SubmissionKind;
  status: SubmissionStatus;
  points: number;
  /** Read-only course brief; submission workflows are separate. */
  brief?: string;
  /** ISO timestamps. */
  dueAt: string | null;
  opensAt?: string | null;
  /** Set on an overdue item that still accepts late work. */
  lateWindowClosesAt?: string | null;
  submittedAt?: string | null;
  score?: number | null;
  /** Labs only. */
  attemptsUsed?: number;
  maxAttempts?: number | null;
  testsPassed?: number;
  testsTotal?: number;
  /** Assignments only — what the learner hands in, e.g. "PDF or link". */
  submissionFormat?: string;
  /** Advisory AI check result, once there is a submission to check. */
  ai?: { label: string; flagged: boolean } | null;
  attention?: SubmissionAttention | null;
}

export interface SubmissionsOverview {
  termLabel: string;
  courses: SubmissionCourse[];
  items: SubmissionItem[];
  /** Short AI-written observations about the learner's recent work. */
  insights: string[];
}

export type ProgressStepState = "done" | "current" | "pending";

export interface SubmissionProgressStep {
  label: string;
  detail: string;
  state: ProgressStepState;
}

export interface SubmissionTestResult {
  name: string;
  passed: boolean;
  /** Overrides the "Passed"/"Failed" wording, e.g. "3 of 3 passed" for the hidden-test row. */
  resultLabel?: string;
  time?: string | null;
  details?: string | null;
  /** Render `details` in monospace (error output). */
  detailsMono?: boolean;
}

export interface SubmissionAttempt {
  id?: string;
  label: string;
  summary: string;
  counted: boolean;
  hasDownload?: boolean;
}

export interface LabStarterFile {
  id: string;
  fileName: string;
  content?: string | null;
  isReadOnly: boolean;
}

export interface LabVisibleTestCase {
  title: string;
  input?: string | null;
  expectedOutput: string;
  pointsWeight: number;
}

export type CheckTone = "ok" | "warn" | "flag" | "neutral";

export interface SubmissionCheckRow {
  label: string;
  value: string;
  tone: CheckTone;
}

export interface SubmissionDetail {
  item: SubmissionItem;
  course: SubmissionCourse;
  /** e.g. "Practice lab", "Assignment". */
  categoryLabel: string;
  submissionType?: "Code" | "File" | "Link";
  language?: string;
  allowedLanguages?: string[] | null;
  starterTemplates?: Record<string, string> | null;
  passPoints?: number;
  timeLimitMinutes?: number;
  latePolicy?: string;
  progress?: SubmissionProgressStep[];
  tests?: { summary: string; rows: SubmissionTestResult[] };
  code?: { fileName: string; source: string; language?: string | null };
  starterFiles?: LabStarterFile[];
  testCases?: LabVisibleTestCase[];
  attempts?: { rows: SubmissionAttempt[]; note?: string };
  scoreSoFar?: {
    score: number;
    parts: { label: string; score: number | null; total: number }[];
  };
  aiChecks?: { rows: SubmissionCheckRow[]; suggestions: string[] };
  feedback?: { by: string; initials: string; gradedAt: string; attemptLabel: string; text: string };
  breakdown?: { part: string; score: string; note: string }[];
  classAverage?: number;
  reevaluationUntil?: string;
  aiSummary?: { rows: SubmissionCheckRow[]; tip: string };
  brief?: { text: string; tasks: string[]; files: { id?: string; name: string; size?: string; isExternal?: boolean }[] };
  rubric?: { criterion: string; points: number }[];
  /** Assignments: what the upload panel accepts. */
  upload?: { fileTypes: string; maxFileMb: number; allowsLink: boolean };
}

export interface LearnerContestTestCaseResult {
  index: number;
  name: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean | null;
  verdict: string | null;
  isHidden: boolean;
}

export interface LearnerContestQuestionResult {
  problemId: string;
  code: string;
  title: string;
  prompt: string | null;
  difficulty: string;
  maxMarks: number;
  yourMarks: number;
  autoGradedMarks: number;
  manualAdjustment: number;
  verdict: string;
  isCorrect: boolean;
  statusLabel: string;
  language: string | null;
  sourceCode: string | null;
  runtimeMs: number | null;
  testsPassed: number;
  testsTotal: number;
  testResults: LearnerContestTestCaseResult[];
}

export interface LearnerContestEvaluation {
  isFinalized: boolean;
  autoEvaluationDone: boolean;
  plagiarismCheckDone: boolean;
  adminReviewDone: boolean;
  finalGradingDone: boolean;
  evaluationType: string;
  evaluationVersion: string;
  plagiarismScanEnabled: boolean;
  similarityPercent: number | null;
  integrityNote: string;
  evaluatorNotes: string | null;
}

export interface LearnerContestLeaderboardRow {
  rank: number;
  initials: string;
  studentName: string;
  rollNumber: string;
  score: number;
  maxMarks: number;
  isCurrentUser: boolean;
  isSameInstitute: boolean;
}

export interface LearnerContestLeaderboard {
  yourRank: number | null;
  totalParticipants: number;
  percentile: number | null;
  autoIssueCertificate: boolean;
  certificateEarned: boolean;
  rows: LearnerContestLeaderboardRow[];
}

export interface LearnerContestResult {
  contestId: string;
  contestSlug: string;
  contestCode: string;
  contestTitle: string;
  status: string;
  submittedAtUtc: string | null;
  durationMinutes: number;
  totalMarks: number;
  yourScore: number;
  accuracyPercent: number;
  autoGradedMarks: number;
  manualAdjustment: number;
  gradedAtUtc: string | null;
  gradedBy: string;
  gradingSummaryNote: string;
  evaluation: LearnerContestEvaluation;
  questions: LearnerContestQuestionResult[];
  leaderboard: LearnerContestLeaderboard;
}
