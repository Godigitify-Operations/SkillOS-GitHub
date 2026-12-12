import type { LearnerContestCard } from "@/services/learner-contests-api";

export interface StudentContestCardItem extends LearnerContestCard {
  difficulty?: string;
  placement?: string;
  illustration?: "code" | "design" | "eye" | "wireframe";
  unitLabel?: string;
}

export interface RecentContestActivityItem {
  id: string;
  contestTitle: string;
  iconSrc: string;
  iconBg: string;
  resultLabel: string;
  resultTone: "amber" | "slate" | "lavender";
  trophyIcon?: string;
  scorePercent: number;
  dateLabel: string;
}

export interface ContestAnalyticsRangeData {
  label: string;
  totalAttempted: number;
  growthBadge: string;
  points: Array<{ month: string; value: number }>;
  wonCount: number;
  top3Count: number;
  participatedCount: number;
}

export type MyContestStatus = "in-progress" | "upcoming" | "completed";

export interface MyContestRowItem {
  id: string;
  slug?: string;
  title: string;
  categoryMeta: string;
  iconSrc: string;
  iconBg: string;
  attemptDate: string;
  rankPosition: string;
  rankTone?: "amber" | "slate" | "lavender" | "muted";
  solvedLabel: string;
  scoreAccuracyLabel: string;
  scoreTone?: "green" | "dark" | "muted";
  status: MyContestStatus;
  statusLabel: string;
  actionLabel: "Join" | "Done" | "View Brief" | "View Report";
}

export interface ReportsHistoryRow {
  id: string;
  contestTitle: string;
  category: string;
  attemptDate: string;
  position: string;
  positionTone: "amber" | "slate" | "lavender";
  participants: string;
  score: number;
  accuracy: number;
  solved: string;
  status: string;
}
