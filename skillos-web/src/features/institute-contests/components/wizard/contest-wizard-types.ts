import { z } from "zod";
import type { ContestCategory, ContestProblemConfig, ScoringModel } from "../../types/contest";

export interface WizardCohortOption {
  id: string;
  name: string;
  shortLabel: string;
  enrolled: number;
  badgeNote: string;
}

export const WIZARD_DOMAINS = [
  "Data Structures & Algorithms",
  "Full Stack Web & APIs",
  "Machine Learning & AI",
  "System Design",
] as const;

export type CompetencyTier = "Beginner" | "Intermediate" | "Advanced";
export type ContestScope = "private" | "public";
export type WizardScoringStyle = "icpc" | "accuracy" | "passfail";

export interface WizardLanguageCard {
  id: "python" | "cpp" | "java" | "go" | "javascript" | "typescript";
  name: string;
  version: string;
  badgeText: string;
  badgeBg: string;
}

export const WIZARD_LANGUAGES: WizardLanguageCard[] = [
  {
    id: "python",
    name: "Python",
    version: "v3.11.8 (CPython)",
    badgeText: "Py",
    badgeBg: "bg-amber-100 text-amber-800",
  },
  {
    id: "cpp",
    name: "C++",
    version: "ISO 20 (g++ 13.2)",
    badgeText: "C++",
    badgeBg: "bg-blue-100 text-blue-800",
  },
  {
    id: "java",
    name: "Java",
    version: "JDK 17 LTS (HotSpot)",
    badgeText: "Jv",
    badgeBg: "bg-orange-100 text-orange-800",
  },
  {
    id: "go",
    name: "Go",
    version: "v1.21.6 Official",
    badgeText: "Go",
    badgeBg: "bg-cyan-100 text-cyan-800",
  },
  {
    id: "javascript",
    name: "JavaScript",
    version: "Node.js 20 LTS & TS 5.3",
    badgeText: "JS",
    badgeBg: "bg-yellow-100 text-yellow-800",
  },
  {
    id: "typescript",
    name: "TypeScript",
    version: "TypeScript 5.3 (Node.js 20)",
    badgeText: "TS",
    badgeBg: "bg-blue-100 text-blue-800",
  },
];

export interface WizardCourseOption {
  id: string;
  label: string;
  courseName: string;
}

export interface ContestWizardState {
  // Step 1: Basic Info
  title: string;
  guidelines: string;
  environments: string[];
  programmeCourseId: string | null;
  courseName: string;
  domains: string[];
  competencyTier: CompetencyTier;
  seriesName: string;
  contestSubtitle: string;
  scope: ContestScope;
  universityId: string | null;
  selectedCohortIds: string[];
  category: ContestCategory;

  // Step 2: Schedule & Proctoring
  startDateTime: string;
  endDateTime: string;
  flexibleStartWindow: boolean;
  durationMinutes: number;
  sessionType: string;
  gracePeriodEnabled: boolean;
  languages: WizardLanguageCard["id"][];
  fullScreenEnforcement: boolean;
  tabSwitchMonitor: boolean;
  aiPlagiarismScan: boolean;
  clipboardLock: boolean;

  // Step 3: Challenges
  problems: ContestProblemConfig[];
  partialCreditEvaluation: boolean;

  // Step 4: Scoring & Rewards
  scoringStyle: WizardScoringStyle;
  scoringModel: ScoringModel;
  realTimeLeaderboard: boolean;
  freezeLeaderboard: boolean;
  anonymousHandles: boolean;
  autoIssueCertificate: boolean;
  completionBenchmark: number;

  // Identity
  contestCode: string;
}

export const INITIAL_WIZARD_PROBLEMS: ContestProblemConfig[] = [
  {
    id: "w-1",
    code: "01",
    title: "Two Sum – Optimized Dynamic Hashing",
    difficulty: "Easy",
    points: 50,
    testCasesCount: 0,
    hiddenCasesCount: 0,
    testCases: [],
    tags: ["Hash Table", "Arrays"],
    solvedCount: 0,
    attemptsCount: 0,
  },
  {
    id: "w-2",
    code: "02",
    title: "Binary Tree Maximum Path Sum",
    difficulty: "Medium",
    points: 100,
    testCasesCount: 0,
    hiddenCasesCount: 0,
    testCases: [],
    tags: ["Trees", "DFS"],
    solvedCount: 0,
    attemptsCount: 0,
  },
  {
    id: "w-3",
    code: "03",
    title: "Shortest Path in Directed Acyclic Graph",
    difficulty: "Medium",
    points: 100,
    testCasesCount: 0,
    hiddenCasesCount: 0,
    testCases: [],
    tags: ["Graph", "Topo Sort"],
    solvedCount: 0,
    attemptsCount: 0,
  },
  {
    id: "w-4",
    code: "04",
    title: "Distributed Cache Eviction Engine",
    difficulty: "Hard",
    points: 150,
    testCasesCount: 0,
    hiddenCasesCount: 0,
    testCases: [],
    tags: ["Concurrency", "LFU"],
    solvedCount: 0,
    attemptsCount: 0,
  },
];

function formatLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function createInitialWizardState(
  nextIndex: number,
  initialScope: ContestScope = "private",
): ContestWizardState {
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 8 * 60 * 60 * 1000);

  return {
    title: "",
    guidelines: "",
    environments: ["C++20", "Java", "Python"],
    programmeCourseId: null,
    courseName: "",
    domains: ["Data Structures & Algorithms"],
    competencyTier: "Intermediate",
    seriesName: "",
    contestSubtitle: "",
    scope: initialScope,
    universityId: null,
    selectedCohortIds: [],
    category: "sprint",

    startDateTime: formatLocalDateTimeInput(start),
    endDateTime: formatLocalDateTimeInput(end),
    flexibleStartWindow: true,
    durationMinutes: 120,
    sessionType: "Single Sitting (Continuous)",
    gracePeriodEnabled: true,
    languages: ["python", "cpp", "java", "go", "javascript"],
    fullScreenEnforcement: true,
    tabSwitchMonitor: true,
    aiPlagiarismScan: true,
    clipboardLock: false,

    problems: [],
    partialCreditEvaluation: true,

    scoringStyle: "icpc",
    scoringModel: "icpc",
    realTimeLeaderboard: true,
    freezeLeaderboard: true,
    anonymousHandles: false,
    autoIssueCertificate: false,
    completionBenchmark: 60,

    contestCode: `CONTEST-${24 + nextIndex}`,
  };
}

export const contestStep1Schema = z
  .object({
    title: z.string().trim().min(1, "Please enter a Contest Title.").max(100, "Contest Title must be 100 characters or fewer."),
    contestCode: z.string().trim().min(1, "Please enter a Contest Code.").max(40, "Contest Code must be 40 characters or fewer."),
    guidelines: z.string().trim().min(1, "Please enter Participant Guidelines.").max(500, "Participant Guidelines must be 500 characters or fewer."),
    scope: z.enum(["private", "public"]),
    selectedCohortIds: z.array(z.string()),
  })
  .refine((data) => data.scope === "public" || data.selectedCohortIds.length > 0, {
    message: "Select at least one target student cohort.",
    path: ["selectedCohortIds"],
  });

export const contestStep2Schema = z
  .object({
    startDateTime: z.string().min(1, "Please select a Start Date & Time."),
    endDateTime: z.string().min(1, "Please select an End Date & Time."),
    durationMinutes: z.number().int().positive("Contest duration must be positive."),
    languages: z.array(z.string()).min(1, "Enable at least one programming language."),
  })
  .superRefine((data, ctx) => {
    const startMs = Date.parse(data.startDateTime);
    const endMs = Date.parse(data.endDateTime);
    if (!Number.isFinite(startMs)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid Start Date & Time.", path: ["startDateTime"] });
      return;
    }
    if (!Number.isFinite(endMs)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid End Date & Time.", path: ["endDateTime"] });
      return;
    }
    if (startMs < Date.now() - 60_000) {
      ctx.addIssue({ code: "custom", message: "Start Date & Time must be in the future.", path: ["startDateTime"] });
    }
    if (endMs <= startMs) {
      ctx.addIssue({ code: "custom", message: "End Date & Time must be after Start Date & Time.", path: ["endDateTime"] });
      return;
    }
    const windowMinutes = (endMs - startMs) / 60_000;
    if (data.durationMinutes > windowMinutes) {
      ctx.addIssue({
        code: "custom",
        message: "Contest duration must fit within the selected Start–End window.",
        path: ["durationMinutes"],
      });
    }
  });

export const contestStep3Schema = z.object({
  problems: z
    .array(
      z.object({
        description: z
          .string()
          .nullable()
          .optional()
          .refine(
            (val) => Boolean(val && val.replace(/<[^>]*>/g, " ").trim().length > 0),
            "Every problem must have a non-empty description.",
          ),
        points: z.number().min(10, "Each problem must be 10–500 points.").max(500, "Each problem must be 10–500 points."),
        testCases: z.array(z.object({
          title: z.string().trim().min(1, "Each test case needs a title.").max(200),
          input: z.string().max(4096, "Test case input must be 4,096 characters or fewer."),
          expectedOutput: z
            .string()
            .max(4096, "Expected output must be 4,096 characters or fewer.")
            .refine((val) => val.trim().length > 0, "Each test case must have a non-empty expected output."),
          isHidden: z.boolean(),
          pointsWeight: z.number().int().min(0).max(10000),
        })).min(1, "Add at least one test case to every problem.").max(50, "Each problem can have at most 50 test cases."),
      }),
    )
    .min(1, "Add at least one coding problem to continue.")
    .superRefine((problems, ctx) => {
      problems.forEach((problem, problemIndex) => {
        const totalWeight = problem.testCases.reduce((sum, testCase) => sum + testCase.pointsWeight, 0);
        if (totalWeight > 10000) {
          ctx.addIssue({
            code: "custom",
            message: "Test case points for a problem cannot exceed 10,000.",
            path: [problemIndex, "testCases"],
          });
        }
      });
    }),
});

export const contestStep4Schema = z.object({
  completionBenchmark: z.number().min(30).max(90),
});
