import type { LessonDto, ModuleDto } from "@/services/courses-api";
import type { StatusTone } from "@/components/shared/status-pill";
import type { SubmissionItem } from "@/features/submissions/data/types";
import { compareByUrgency, dueLine } from "@/features/submissions/utils/submission-format";
import type { CourseLearning, LessonState } from "../data/types";

export function sortedModules(modules: ModuleDto[]): ModuleDto[] {
  return [...modules].sort((a, b) => a.orderIndex - b.orderIndex);
}

export function sortedLessons(module: ModuleDto): LessonDto[] {
  return [...module.lessons].sort((a, b) => a.orderIndex - b.orderIndex);
}

export function lessonState(learning: CourseLearning, lessonId: string): LessonState {
  return learning.lessonStates[lessonId] ?? "not-started";
}

export type ModuleState = "done" | "active" | "not-started";

export interface ModuleProgress {
  pct: number;
  state: ModuleState;
  watched: number;
  total: number;
}

/** A module's share of watched lessons, and whether it is finished, under way or untouched. */
export function moduleProgress(module: ModuleDto, learning: CourseLearning): ModuleProgress {
  const total = module.lessons.length;
  let watched = 0;
  let started = false;
  for (const lesson of module.lessons) {
    const state = lessonState(learning, lesson.id);
    if (state === "watched") watched += 1;
    if (state !== "not-started") started = true;
  }
  const pct = total === 0 ? 0 : Math.round((watched / total) * 100);
  const state: ModuleState = total > 0 && watched === total ? "done" : started ? "active" : "not-started";
  return { pct, state, watched, total };
}

export function courseLessonTotals(modules: ModuleDto[], learning: CourseLearning) {
  let watched = 0;
  let total = 0;
  for (const m of modules) {
    for (const lesson of m.lessons) {
      total += 1;
      if (lessonState(learning, lesson.id) === "watched") watched += 1;
    }
  }
  return { watched, total, pct: total === 0 ? 0 : Math.round((watched / total) * 100) };
}

/** The module number an item belongs to, read from its "Module 3 · Linked lists" label. */
export function itemModuleNumber(item: SubmissionItem): number | null {
  const match = /module\s+(\d+)/i.exec(item.module);
  return match ? Number(match[1]) : null;
}

/** Labs and assignments grouped by module number, so the curriculum can list them under their module. */
export function itemsByModule(items: SubmissionItem[]): Map<number, SubmissionItem[]> {
  const map = new Map<number, SubmissionItem[]>();
  for (const item of items) {
    const n = itemModuleNumber(item);
    if (n == null) continue;
    map.set(n, [...(map.get(n) ?? []), item]);
  }
  return map;
}

export interface GradeSummary {
  labs: { pct: number | null; scored: number; possible: number };
  assignments: { pct: number | null; scored: number; possible: number };
  overallPct: number | null;
  awaiting: number;
}

function totals(items: SubmissionItem[]) {
  const graded = items.filter((i) => i.status === "graded" && i.score != null);
  const scored = graded.reduce((sum, i) => sum + (i.score ?? 0), 0);
  const possible = graded.reduce((sum, i) => sum + i.points, 0);
  return { scored, possible, pct: possible === 0 ? null : Math.round((scored / possible) * 100) };
}

/** Graded work so far. Weights are the instructor's to set, so the overall is points-based for now. */
export function gradeSummary(items: SubmissionItem[]): GradeSummary {
  const labs = totals(items.filter((i) => i.kind === "lab"));
  const assignments = totals(items.filter((i) => i.kind === "assignment"));
  const all = totals(items);
  return {
    labs,
    assignments,
    overallPct: all.pct,
    awaiting: items.filter((i) => i.status === "awaiting").length,
  };
}

/** Open work with a due date that hasn't passed, soonest first. */
export function upcomingItems(items: SubmissionItem[], now = new Date()): SubmissionItem[] {
  return items
    .filter((i) => i.status === "todo" && i.dueAt && new Date(i.dueAt) >= now && !(i.opensAt && new Date(i.opensAt) > now))
    .sort(compareByUrgency);
}

/** Shared status pill for labs and assignments across the course-learning tabs. */
export function workStatusPill(item: SubmissionItem): { tone: StatusTone; label: string } {
  if (item.status === "graded" && item.score != null) {
    return {
      tone: "positive",
      label: `Graded ${item.score}/${item.points}`,
    };
  }
  if (item.status === "awaiting") {
    return {
      tone: "info",
      label: item.kind === "lab" ? "Awaiting grade" : "Under review",
    };
  }
  const due = dueLine(item);
  if (due.tone === "red") return { tone: "destructive", label: due.text };
  if (due.tone === "amber") return { tone: "warning", label: due.text };
  return { tone: "neutral", label: due.text };
}
