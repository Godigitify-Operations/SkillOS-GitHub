"use client";

import {
  Award,
  BarChart3,
  Calendar,
  Check,
  Clock,
  Code2,
  Copy,
  Cpu,
  Layers,
  Pencil,
  Scale,
  ShieldCheck,
  Star,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { FaJava } from "react-icons/fa6";
import { SiCplusplus, SiGo, SiJavascript, SiPython, SiTypescript } from "react-icons/si";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type ContestWizardState, type WizardCohortOption } from "./contest-wizard-types";

interface Step5Props {
  state: ContestWizardState;
  cohorts: WizardCohortOption[];
  globalLearnerCount?: number;
  isGlobalContest?: boolean;
  onJumpToStep: (step: number) => void;
}

export function Step5Review({
  state,
  cohorts,
  globalLearnerCount = 0,
  isGlobalContest = false,
  onJumpToStep,
}: Step5Props) {
  const selectedCohorts = cohorts.filter((c) =>
    state.selectedCohortIds.includes(c.id),
  );
  const totalTargeted = isGlobalContest
    ? globalLearnerCount
    : selectedCohorts.reduce((sum, c) => sum + c.enrolled, 0);
  const totalPoints = state.problems.reduce((sum, p) => sum + p.points, 0);

  const easyCount = state.problems.filter((p) => p.difficulty === "Easy").length;
  const medCount = state.problems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = state.problems.filter((p) => p.difficulty === "Hard").length;

  const formattedWindow = state.startDateTime
    ? new Date(state.startDateTime).toLocaleString("en-IN", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Scheduled";

  const copyCode = () => {
    navigator.clipboard?.writeText(state.contestCode).catch(() => {});
    toast.success(`Copied ${state.contestCode}`);
  };

  const overviewRows = [
    {
      icon: Trophy,
      label: "Contest Scope",
      value: isGlobalContest ? "Global (All Learners)" : "Institute-Specific",
      valueClass: "font-semibold text-foreground",
    },
    {
      icon: Code2,
      label: "Languages",
      value: `${state.languages.length} Enabled`,
      valueClass: "font-semibold text-foreground",
    },
    {
      icon: Star,
      label: "Total Points",
      value: String(totalPoints),
      valueClass: "font-mono font-bold text-foreground",
    },
    {
      icon: Clock,
      label: "Est. Duration",
      value: `${state.durationMinutes} Minutes`,
      valueClass: "font-semibold text-foreground",
    },
    {
      icon: Users,
      label: "Participants",
      value: isGlobalContest
        ? `${totalTargeted} (Global)`
        : `${totalTargeted} (${selectedCohorts.map((c) => c.shortLabel).join(" & ") || "No Cohorts"})`,
      valueClass: "font-semibold tabular-nums text-foreground",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Main Contest Summary Container */}
      <Card className="gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs">
        {/* Top Contest Preview Banner */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/70 bg-muted/25 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                {state.competencyTier}
              </span>
              <span className="text-xs text-muted-foreground">
                {isGlobalContest
                  ? "Global (All Learners)"
                  : selectedCohorts.map((c) => c.shortLabel).join(", ") || "No Cohorts"}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="text-xs font-medium tabular-nums text-foreground">
                {totalTargeted} {isGlobalContest ? "Active" : "Enrolled"}
              </span>
            </div>
            <h2 className="truncate text-xl font-extrabold tracking-tight text-foreground">
              {state.title}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Calendar className="size-3.5 text-brand" />
                {formattedWindow} IST
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="size-3.5 text-brand" />
                {state.durationMinutes} Mins
              </span>
              <span>•</span>
              <button
                type="button"
                onClick={() => onJumpToStep(1)}
                className="font-semibold text-brand hover:underline cursor-pointer"
              >
                Edit Info
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => onJumpToStep(2)}
                className="font-semibold text-brand hover:underline cursor-pointer"
              >
                Edit Schedule
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border bg-card px-3.5 py-2 text-xs font-medium text-muted-foreground shadow-xs transition-colors hover:border-brand/40 hover:text-foreground sm:self-center cursor-pointer"
          >
            <span>ID:</span>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-brand">
              {state.contestCode}
            </span>
            <Copy className="size-3.5 text-muted-foreground" />
          </button>
        </div>

        {/* Asymmetric 7 / 5 Launch Sheet */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left 7 cols: Problem Lineup & Languages */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="rounded-xl border border-border/70 bg-card p-5">
              <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                    <Code2 className="size-4" />
                  </div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-foreground">Problem Lineup</h3>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
                      {state.problems.length} {state.problems.length === 1 ? "Problem" : "Problems"} · {totalPoints} pts
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => onJumpToStep(3)}
                  className="h-8 gap-1.5 rounded-full border-brand/25 bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand/15 cursor-pointer"
                >
                  <Pencil className="size-3" />
                  Edit
                </Button>
              </div>

              <div className="divide-y divide-border/60">
                {state.problems.length === 0 ? (
                  <p className="py-4 text-xs text-muted-foreground">No problems attached yet.</p>
                ) : (
                  state.problems.map((p, idx) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 py-3 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft font-mono text-xs font-bold text-brand">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate text-sm font-semibold text-foreground">
                          {p.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={
                            p.difficulty === "Easy"
                              ? "rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                              : p.difficulty === "Medium"
                                ? "rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700"
                                : "rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700"
                          }
                        >
                          {p.difficulty}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                          {p.points} pts
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Cpu className="size-3.5 text-brand" />
                  Allowed Runtimes:
                </span>
                  {state.languages.map((lang) => {
                  const badge =
                    lang === "python"
                      ? { icon: <SiPython className="size-3.5 text-lang-python" />, label: "Python" }
                      : lang === "cpp"
                        ? { icon: <SiCplusplus className="size-3.5 text-lang-cpp" />, label: "C++" }
                        : lang === "java"
                          ? { icon: <FaJava className="size-3.5 text-lang-java" />, label: "Java" }
                          : lang === "go"
                            ? { icon: <SiGo className="size-3.5 text-lang-go" />, label: "Go" }
                            : lang === "typescript"
                              ? { icon: <SiTypescript className="size-3.5 text-lang-ts" />, label: "TypeScript" }
                              : lang === "javascript"
                                ? { icon: <SiJavascript className="size-3.5 rounded-[2px] bg-lang-js-bg text-lang-js" />, label: "JavaScript" }
                                : { icon: <Code2 className="size-3.5" />, label: lang };
                  return (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-semibold text-foreground"
                    >
                      {badge.icon}
                      {badge.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Scoring, Leaderboard & Security Sheet */}
          <div className="rounded-xl border border-border/70 bg-card p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <Trophy className="size-4" />
                </div>
                <h3 className="text-sm font-bold text-foreground">Rules &amp; Scoring</h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(4)}
                className="h-8 gap-1.5 rounded-full border-brand/25 bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand/15 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="divide-y divide-border/60 text-sm">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Scale className="size-3.5 text-brand" />
                  Ranking Model
                </span>
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                  {state.scoringStyle === "icpc"
                    ? "Standard ICPC Style"
                    : state.scoringStyle === "accuracy"
                      ? "Score & Accuracy"
                      : "Pass-or-Fail"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <BarChart3 className="size-3.5 text-emerald-600" />
                  Leaderboard
                </span>
                <span
                  className={
                    state.realTimeLeaderboard
                      ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                      : "rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
                  }
                >
                  {state.realTimeLeaderboard ? "Enabled" : "Hidden"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <UserCheck className="size-3.5 text-muted-foreground" />
                  Display Handles
                </span>
                <span className="font-semibold text-foreground">
                  {state.anonymousHandles ? "Anonymous (Roll No.)" : "Real Names"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
                  <ShieldCheck className="size-3.5 text-brand" />
                  Proctoring
                </span>
                <div className="flex flex-wrap justify-end gap-1">
                  {state.fullScreenEnforcement && (
                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                      Full-Screen
                    </span>
                  )}
                  {state.tabSwitchMonitor && (
                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                      Tab Lock
                    </span>
                  )}
                  {state.aiPlagiarismScan && (
                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                      AST
                    </span>
                  )}
                  {!state.fullScreenEnforcement && !state.tabSwitchMonitor && !state.aiPlagiarismScan && (
                    <span className="text-xs text-muted-foreground">Off</span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Layers className="size-3.5 text-violet-600" />
                  Difficulty Mix
                </span>
                <span className="text-xs font-semibold tabular-nums text-foreground">
                  {easyCount}E / {medCount}M / {hardCount}H
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Award className="size-3.5 text-amber-500" />
                  Certificate
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  Coming Soon
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Ready to Launch Banner */}
      <div className="flex items-center gap-3.5 rounded-[16px] border border-emerald-200 bg-emerald-50 px-5 py-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
          <Check className="size-5 stroke-[2.5]" />
        </div>
        <div>
          <p className="text-[15px] font-bold text-emerald-800">Ready to Launch!</p>
          <p className="text-xs text-emerald-700">
            All 4 stages are completed and validated. You can now publish the contest.
          </p>
        </div>
      </div>

      {/* Bottom 2-Card Overview & Final Checks */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h3 className="text-sm font-bold text-foreground">Contest Overview</h3>
          <div className="flex flex-col gap-1 text-xs">
            {overviewRows.map((row, idx) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2.5",
                    idx % 2 === 0 ? "bg-muted/40" : "bg-white",
                  )}
                >
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <Icon className="size-3.5 text-brand" />
                    {row.label}
                  </span>
                  <span className={row.valueClass}>{row.value}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h3 className="text-sm font-bold text-foreground">Final Checks</h3>
          <ul className="divide-y divide-border/60 text-xs font-medium text-foreground">
            {[
              "Contest details & target audience configured",
              "Time window & proctoring rules set",
              "Problem set & scoring weight defined",
              "Ranking, leaderboard & rewards configured",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check className="size-3 stroke-[3]" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
