import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FlaskConical,
  GraduationCap,
  KeyRound,
  LineChart,
  TriangleAlert,
  Trophy,
} from "lucide-react";
import type { StatusTone } from "@/components/shared/status-pill";

/**
 * The institute's report library: every report the hub lists and the viewer can open.
 *
 * One list drives both screens, so adding a report is one entry here. A report whose `hasData` is
 * false still gets a card and a viewer page; the viewer says its data is not available yet rather
 * than inventing figures. Only Student Performance has data today, and that is sample data — see
 * `student-performance-sample.ts`.
 */

export type ReportCategoryId = "academic" | "assessments" | "engagement" | "skills" | "administration";

export interface ReportCategory {
  id: ReportCategoryId;
  label: string;
  description: string;
  /** Tints the report's icon tile — the shared status tones, so the hub matches every other list. */
  tone: StatusTone;
}

export interface ReportDefinition {
  id: string;
  title: string;
  description: string;
  category: ReportCategoryId;
  icon: LucideIcon;
  /** How often the underlying data refreshes, as shown on the card. */
  cadence: string;
  /** A short highlight on the card ("Most used", "Action needed"). */
  badge?: { label: string; tone: StatusTone };
  hasData: boolean;
}

export const REPORT_CATEGORIES: readonly ReportCategory[] = [
  { id: "academic", label: "Academic", description: "Progress and outcomes by student, course and batch", tone: "info" },
  { id: "assessments", label: "Assessments", description: "Assignments, labs and contests", tone: "warning" },
  { id: "engagement", label: "Engagement", description: "Who is active, and who is slipping", tone: "positive" },
  { id: "skills", label: "Skills & placement", description: "From each learner's Skill Passport", tone: "accent" },
  { id: "administration", label: "Administration", description: "Intake, seats and licence usage", tone: "neutral" },
];

export const REPORTS: readonly ReportDefinition[] = [
  {
    id: "student-performance",
    title: "Student Performance",
    description: "Average score, submissions and lab completion for each student, ranked within the batch.",
    category: "academic",
    icon: LineChart,
    cadence: "Updated daily",
    badge: { label: "Most used", tone: "info" },
    hasData: true,
  },
  {
    id: "course-completion",
    title: "Course Completion",
    description: "How far each batch has moved through every course, with the modules where learners stall.",
    category: "academic",
    icon: BookOpen,
    cadence: "Updated daily",
    hasData: false,
  },
  {
    id: "batch-comparison",
    title: "Batch Comparison",
    description: "Batches side by side on score, attendance and completion, for the same date range.",
    category: "academic",
    icon: BarChart3,
    cadence: "Updated weekly",
    hasData: false,
  },
  {
    id: "assignment-submissions",
    title: "Assignment Submissions",
    description: "Submitted, pending and late work per assignment, with on-time rate by course.",
    category: "assessments",
    icon: ClipboardCheck,
    cadence: "Updated hourly",
    hasData: false,
  },
  {
    id: "contest-results",
    title: "Contest Results",
    description: "Participation, scores and problems solved for every contest, with the top performers.",
    category: "assessments",
    icon: Trophy,
    cadence: "After each contest",
    hasData: false,
  },
  {
    id: "lab-completion",
    title: "Lab Completion",
    description: "Attempts and completions for each lab, and the average tries it takes to pass.",
    category: "assessments",
    icon: FlaskConical,
    cadence: "Updated daily",
    hasData: false,
  },
  {
    id: "learner-engagement",
    title: "Learner Engagement",
    description: "Active days, time spent and last sign-in for each learner over the chosen period.",
    category: "engagement",
    icon: Activity,
    cadence: "Updated daily",
    hasData: false,
  },
  {
    id: "at-risk-students",
    title: "At-risk Students",
    description: "Learners with low scores, missed deadlines or long inactivity, and why each was flagged.",
    category: "engagement",
    icon: TriangleAlert,
    cadence: "Updated daily",
    badge: { label: "Action needed", tone: "destructive" },
    hasData: false,
  },
  {
    id: "skill-readiness",
    title: "Skill Readiness",
    description: "Verified skills and passport completeness per learner, grouped into placement-readiness bands.",
    category: "skills",
    icon: Award,
    cadence: "Updated weekly",
    hasData: false,
  },
  {
    id: "programme-enrollment",
    title: "Programme Enrollment",
    description: "Seats offered against students enrolled for each programme, with the fill rate.",
    category: "administration",
    icon: GraduationCap,
    cadence: "Per intake",
    hasData: false,
  },
  {
    id: "licence-utilization",
    title: "Licence Utilization",
    description: "Seats allocated, accounts activated and invites still pending, by batch.",
    category: "administration",
    icon: KeyRound,
    cadence: "Updated daily",
    hasData: false,
  },
];

export function getReport(id: string): ReportDefinition | undefined {
  return REPORTS.find((report) => report.id === id);
}

export function getReportCategory(id: ReportCategoryId): ReportCategory {
  const category = REPORT_CATEGORIES.find((c) => c.id === id);
  if (!category) throw new Error(`Unknown report category: ${id}`);
  return category;
}
