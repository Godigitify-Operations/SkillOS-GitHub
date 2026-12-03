import type { ContestCategory, ContestProblemConfig, ScoringModel } from "../../types/contest";

export interface WizardCohortOption {
  id: string;
  name: string;
  shortLabel: string;
  enrolled: number;
  badgeNote: string;
}

export const WIZARD_COHORTS: WizardCohortOption[] = [
  {
    id: "cs-2022-26",
    name: "CS 2022–26 Batch 1",
    shortLabel: "Cohort A",
    enrolled: 142,
    badgeNote: "142 enrolled",
  },
  {
    id: "cs-2023-27",
    name: "CS 2023–27 Batch 2",
    shortLabel: "Cohort B",
    enrolled: 118,
    badgeNote: "118 enrolled",
  },
  {
    id: "general-pool",
    name: "General University Pool",
    shortLabel: "General Pool",
    enrolled: 450,
    badgeNote: "450 eligible",
  },
];

export const WIZARD_DOMAINS = [
  "Data Structures & Algorithms",
  "Full Stack Web & APIs",
  "Machine Learning & AI",
  "System Design",
] as const;

export const WIZARD_COURSES = [
  "Data Structures & Algorithms",
  "Operating Systems & Concurrency",
  "Database Management Systems",
  "Programming in Python",
] as const;

export type CompetencyTier = "Beginner" | "Intermediate" | "Advanced";
export type ContestScope = "private" | "public";
export type WizardScoringStyle = "icpc" | "accuracy" | "passfail";

export interface WizardLanguageCard {
  id: "python" | "cpp" | "java" | "go" | "javascript";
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
];

export interface ContestWizardState {
  // Step 1: Basic Info
  title: string;
  guidelines: string;
  environments: string[];
  courseName: string;
  domains: string[];
  competencyTier: CompetencyTier;
  seriesName: string;
  contestSubtitle: string;
  scope: ContestScope;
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
    testCasesCount: 24,
    hiddenCasesCount: 20,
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
    testCasesCount: 24,
    hiddenCasesCount: 20,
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
    testCasesCount: 30,
    hiddenCasesCount: 25,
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
    testCasesCount: 40,
    hiddenCasesCount: 34,
    tags: ["Concurrency", "LFU"],
    solvedCount: 0,
    attemptsCount: 0,
  },
];

export function createInitialWizardState(nextIndex: number): ContestWizardState {
  return {
    title: "Annual Collegiate Coding Sprint 2025",
    guidelines: "Welcome to the 2025 Algorithmic Duel",
    environments: ["C++20", "Java", "Python"],
    courseName: "Data Structures & Algorithms",
    domains: ["Full Stack Web & APIs", "Machine Learning & AI"],
    competencyTier: "Intermediate",
    seriesName: "DUCAT Collegiate Series",
    contestSubtitle: "Algorithmic Mastery 2025",
    scope: "private",
    selectedCohortIds: ["cs-2022-26", "cs-2023-27"],
    category: "sprint",

    startDateTime: "2025-10-24T10:00",
    endDateTime: "2025-10-24T18:00",
    flexibleStartWindow: true,
    durationMinutes: 120,
    sessionType: "Single Sitting (Continuous)",
    gracePeriodEnabled: true,
    languages: ["python", "cpp", "java", "go", "javascript"],
    fullScreenEnforcement: true,
    tabSwitchMonitor: true,
    aiPlagiarismScan: true,
    clipboardLock: false,

    problems: INITIAL_WIZARD_PROBLEMS,
    partialCreditEvaluation: true,

    scoringStyle: "icpc",
    scoringModel: "icpc",
    realTimeLeaderboard: true,
    freezeLeaderboard: true,
    anonymousHandles: false,
    autoIssueCertificate: true,
    completionBenchmark: 60,

    contestCode: `SPRINT-DUCAT-${24 + nextIndex}`,
  };
}
