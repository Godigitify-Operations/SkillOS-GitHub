import type { StatusTone } from "@/components/shared/status-pill";
import type { SubmissionItem, SubmissionStatus } from "../data/types";

/**
 * Turns the facts on a `SubmissionItem` into the words the Submissions screen shows. Kept apart
 * from the components so the board, by-course and timeline views all say the same thing.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Monday of the week containing `date`. */
export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const offset = (d.getDay() + 6) % 7; // Mon = 0 … Sun = 6
  d.setDate(d.getDate() - offset);
  return d;
}

/** Whole calendar days from today to `iso` (negative = past). */
export function daysUntil(iso: string, now = new Date()): number {
  return Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(now).getTime()) / DAY_MS);
}

export function formatShortDate(iso: string | Date): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatRange(from: Date, to: Date): string {
  const sameMonth = from.getMonth() === to.getMonth();
  const start = sameMonth ? String(from.getDate()) : formatShortDate(from);
  return `${start}–${formatShortDate(to)}`;
}

export type DueTone = "red" | "amber" | "grey" | "green";

function relativeDays(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/** The status line on a card: when it is due, or how it went. */
export function dueLine(item: SubmissionItem, now = new Date()): { text: string; tone: DueTone } {
  switch (item.status) {
    case "overdue":
      if (item.lateWindowClosesAt && new Date(item.lateWindowClosesAt) > now) {
        return { text: `Late window closes ${formatShortDate(item.lateWindowClosesAt)}`, tone: "red" };
      }
      return {
        text: item.dueAt ? `Missed · closed ${formatShortDate(item.dueAt)}` : "Missed",
        tone: "red",
      };
    case "todo": {
      if (item.opensAt && new Date(item.opensAt) > now) {
        return { text: `Opens ${formatShortDate(item.opensAt)}`, tone: "grey" };
      }
      if (!item.dueAt) return { text: "No due date", tone: "grey" };
      const days = daysUntil(item.dueAt, now);
      if (days <= 7) {
        return { text: `Due ${relativeDays(days)} · ${formatShortDate(item.dueAt)}`, tone: "amber" };
      }
      return { text: `Due ${formatShortDate(item.dueAt)}`, tone: "grey" };
    }
    case "awaiting":
      return {
        text: item.submittedAt ? `Submitted ${formatShortDate(item.submittedAt)}` : "Submitted",
        tone: "grey",
      };
    case "returned":
      return { text: "Revision requested", tone: "amber" };
    case "graded":
      return { text: `${item.score ?? "—"} / ${item.points}`, tone: "green" };
  }
}

/** "1 of 3 tries" for labs, the hand-in format for assignments. */
export function triesLabel(item: SubmissionItem): string {
  if (item.kind === "assignment") return item.submissionFormat ?? "File upload";
  const used = item.attemptsUsed ?? 0;
  if (item.maxAttempts == null) return used ? `${used} tries · unlimited` : "Unlimited tries";
  return `${used} of ${item.maxAttempts} tries`;
}

export function attemptsLeft(item: SubmissionItem): number | null {
  if (item.kind !== "lab" || item.maxAttempts == null) return null;
  return Math.max(0, item.maxAttempts - (item.attemptsUsed ?? 0));
}

function isPreview(item: SubmissionItem, now: Date): boolean {
  return item.status === "todo" && !!item.opensAt && new Date(item.opensAt) > now;
}

/** The card's button: its wording, and whether it is the filled (primary) one. */
export function primaryAction(item: SubmissionItem, now = new Date()): { label: string; primary: boolean } {
  switch (item.status) {
    case "overdue":
      return !item.lateWindowClosesAt || new Date(item.lateWindowClosesAt) > now
        ? { label: "Submit late", primary: true }
        : { label: "View", primary: false };
    case "todo":
      if (isPreview(item, now)) return { label: "Preview", primary: false };
      if (item.kind === "assignment") return { label: "Open", primary: true };
      return (item.attemptsUsed ?? 0) > 0
        ? { label: "Continue", primary: true }
        : { label: "Start lab", primary: true };
    case "awaiting":
      return { label: "Open", primary: false };
    case "returned":
      return { label: "Revise", primary: true };
    case "graded":
      return { label: "Feedback", primary: false };
  }
}

/** The "Needs your attention" tag — a short reason, separate from the server's longer note. */
export function attentionTag(item: SubmissionItem, now = new Date()): string {
  if (item.attention?.tone === "purple") return "AI flag · reply needed";
  if (item.status === "overdue" && item.lateWindowClosesAt) {
    const days = daysUntil(item.lateWindowClosesAt, now);
    return `Late window closes ${relativeDays(Math.max(0, days))}`;
  }
  if (item.dueAt) {
    const base = `Due ${relativeDays(Math.max(0, daysUntil(item.dueAt, now)))}`;
    const notStarted = item.kind === "lab" && (item.attemptsUsed ?? 0) === 0;
    return notStarted ? `${base} · not started` : base;
  }
  return "Needs attention";
}

export function attentionCta(item: SubmissionItem, now = new Date()): string {
  if (item.attention?.tone === "purple") return "See the report";
  const action = primaryAction(item, now).label;
  return action === "Continue" ? "Continue lab" : action;
}

export type TimelineBucket = "overdue" | "week" | "next" | "later" | "past";

export function timelineBucket(item: SubmissionItem, now = new Date()): TimelineBucket {
  if (item.status === "overdue") return "overdue";
  if (item.status === "awaiting" || item.status === "graded") return "past";
  if (!item.dueAt) return "later";
  const weekStart = startOfWeek(now);
  const due = new Date(item.dueAt).getTime();
  const endOfWeek = weekStart.getTime() + 7 * DAY_MS;
  if (due < endOfWeek) return "week";
  if (due < endOfWeek + 7 * DAY_MS) return "next";
  return "later";
}

export const STATUS_COLUMNS: { status: SubmissionStatus; label: string; dot: string }[] = [
  { status: "overdue", label: "Overdue", dot: "#DC2626" },
  { status: "todo", label: "To do", dot: "#D97706" },
  { status: "awaiting", label: "Awaiting grade", dot: "#364DD2" },
  { status: "graded", label: "Graded", dot: "#16A34A" },
];

/** Tone for a status shown as a `DotPill` (by-course rows). */
export const STATUS_TONE: Record<SubmissionStatus, StatusTone> = {
  overdue: "destructive",
  todo: "warning",
  returned: "warning",
  awaiting: "info",
  graded: "positive",
};

/** Sort key: soonest due first; submitted/graded work most recent first. */
export function compareByUrgency(a: SubmissionItem, b: SubmissionItem): number {
  const done = (i: SubmissionItem) => i.status === "awaiting" || i.status === "graded";
  if (done(a) !== done(b)) return done(a) ? 1 : -1;
  if (done(a)) {
    return new Date(b.submittedAt ?? 0).getTime() - new Date(a.submittedAt ?? 0).getTime();
  }
  return new Date(a.dueAt ?? 8.64e15).getTime() - new Date(b.dueAt ?? 8.64e15).getTime();
}
