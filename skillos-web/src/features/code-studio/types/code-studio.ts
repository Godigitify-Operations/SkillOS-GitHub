/**
 * Code Studio Types matching Figma Frame #452:1252 ("code flow university student"):
 * - Assignments with status, score, due date, category, and instructor details
 * - Current enrolled courses with progress
 * - Recent student activities
 * - Performance metrics (Score donut + trend chart data)
 */

export type AssignmentStatus = "graded" | "submitted" | "pending";
export type AssignmentCategory = "Assignment" | "Project";

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  instructor: string;
  category: AssignmentCategory;
  status: AssignmentStatus;
  score?: {
    earned: number;
    total: number;
  };
  reviewStatus?: string;
  dueDate?: string;
}

export interface CurrentCourse {
  id: string;
  title: string;
  assignmentsCount: number;
  averageGrade: number; // e.g., 82 for "82% Avg."
  progressPercent: number; // 0 - 100
}

export type ActivityType = "graded" | "submitted" | "assigned" | "team";

export interface RecentActivity {
  id: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface TrendDataPoint {
  label: string; // e.g., "A1", "A2"
  score: number; // 0 - 100
}

export interface PerformanceStats {
  overallScore: number; // e.g., 78 for 78%
  completedCount: number; // e.g., 8
  pendingCount: number; // e.g., 2
  gradedCount: number; // e.g., 2
  trend: TrendDataPoint[];
}

