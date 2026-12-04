"use client";

import {
  Calendar,
  Check,
  Clock,
  Code2,
  Copy,
  Info,
  Monitor,
  Pencil,
  ShieldCheck,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type ContestWizardState, type WizardCohortOption } from "./contest-wizard-types";

interface Step5Props {
  state: ContestWizardState;
  cohorts: WizardCohortOption[];
  onJumpToStep: (step: number) => void;
}

export function Step5Review({ state, cohorts, onJumpToStep }: Step5Props) {
  const selectedCohorts = cohorts.filter((c) =>
    state.selectedCohortIds.includes(c.id),
  );
  const totalTargeted = selectedCohorts.reduce((sum, c) => sum + c.enrolled, 0);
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
      label: "Contest Type",
      value: state.scope === "private" ? "Private Institutional" : "Public Invitational",
      valueClass: "font-semibold text-foreground",
    },
    {
      icon: Monitor,
      label: "Execution Mode",
      value: "Online (Auto-Submission)",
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
      value: `${totalTargeted} (${selectedCohorts.map((c) => c.shortLabel).join(" & ") || "All Cohorts"})`,
      valueClass: "font-semibold tabular-nums text-foreground",
    },
    {
      icon: ShieldCheck,
      label: "Integrity Grade",
      value:
        state.fullScreenEnforcement && state.aiPlagiarismScan
          ? "Strict (Tier A+)"
          : "Standard",
      valueClass: "font-semibold text-emerald-600",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Main Contest Summary Container */}
      <Card className="gap-4 rounded-[18px] border border-border bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <h2 className="text-[16px] font-bold text-foreground">Contest Summary</h2>
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:text-foreground cursor-pointer"
          >
            <span>Contest ID:</span>
            <span className="font-mono font-bold text-foreground">{state.contestCode}</span>
            <Copy className="size-3.5 text-muted-foreground" />
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          {/* 1. Basic Info & Audience */}
          <div className="rounded-[14px] border border-border bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                  <Info className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">1. Basic Info &amp; Audience</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Contest identity, description, domains, and target cohorts.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(1)}
                className="h-8 gap-1.5 rounded-lg border-brand/25 bg-brand-tint/80 px-3 text-xs font-semibold text-brand hover:bg-brand-soft/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Contest Name</p>
                <p className="mt-0.5 font-bold text-foreground">{state.title}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Target Cohort</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {selectedCohorts.map((c) => c.shortLabel).join(", ") || "All Cohorts"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Student Pool</p>
                <p className="mt-0.5 font-bold tabular-nums text-foreground">
                  {totalTargeted} Enrolled
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Competency Tier</p>
                <span className="mt-0.5 inline-block rounded-full bg-brand-tint px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  {state.competencyTier}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Schedule & Proctoring */}
          <div className="rounded-[14px] border border-border bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                  <Calendar className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">2. Schedule &amp; Proctoring</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Time window, duration, and security configurations.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(2)}
                className="h-8 gap-1.5 rounded-lg border-brand/25 bg-brand-tint/80 px-3 text-xs font-semibold text-brand hover:bg-brand-soft/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Execution Window</p>
                <p className="mt-0.5 font-bold text-foreground">{formattedWindow} IST</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Duration</p>
                <p className="mt-0.5 font-bold tabular-nums text-foreground">
                  {state.durationMinutes} Minutes
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Session Type</p>
                <p className="mt-0.5 font-semibold text-foreground">{state.sessionType}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Security &amp; Proctoring</p>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {state.fullScreenEnforcement && (
                    <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-semibold text-brand">
                      Full-Screen Lock
                    </span>
                  )}
                  {state.tabSwitchMonitor && (
                    <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-semibold text-brand">
                      Tab Monitor
                    </span>
                  )}
                  {state.aiPlagiarismScan && (
                    <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-semibold text-brand">
                      AST
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Challenges & Problems */}
          <div className="rounded-[14px] border border-border bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                  <Code2 className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">3. Challenges &amp; Problems</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Problem set, point distribution, and difficulty configuration.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(3)}
                className="h-8 gap-1.5 rounded-lg border-brand/25 bg-brand-tint/80 px-3 text-xs font-semibold text-brand hover:bg-brand-soft/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Total Problems</p>
                <p className="mt-0.5 font-bold tabular-nums text-foreground">
                  {state.problems.length} Problems
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Total Points</p>
                <p className="mt-0.5 font-bold tabular-nums text-foreground">
                  {totalPoints} Points
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Difficulty Spectrum</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 font-medium text-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    {easyCount} Easy
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2 rounded-full bg-amber-500" />
                    {medCount} Med
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2 rounded-full bg-rose-500" />
                    {hardCount} Hard
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Attached Problems</p>
                <p className="mt-0.5 truncate font-semibold text-foreground">
                  {state.problems.map((p) => p.title.split("–")[0].trim()).join(", ")}
                </p>
              </div>
            </div>
          </div>

          {/* 4. Scoring & Rewards */}
          <div className="rounded-[14px] border border-border bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                  <Trophy className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">4. Scoring &amp; Rewards</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Ranking model, leaderboard, and recognition settings.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(4)}
                className="h-8 gap-1.5 rounded-lg border-brand/25 bg-brand-tint/80 px-3 text-xs font-semibold text-brand hover:bg-brand-soft/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Ranking Model</p>
                <span className="mt-0.5 inline-block rounded-full bg-brand-tint px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  {state.scoringStyle === "icpc"
                    ? "Standard ICPC Style"
                    : state.scoringStyle === "accuracy"
                      ? "Score & Accuracy"
                      : "Pass-or-Fail"}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Leaderboard</p>
                <span className="mt-0.5 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                  {state.realTimeLeaderboard ? "✓ Enabled" : "Hidden"}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Rewards &amp; Badges</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  Gold (1–3) • Silver (4–10) • Bronze (11–25)
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground">Certificate</p>
                <span className="mt-0.5 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                  {state.autoIssueCertificate ? "✓ Auto-Issue Enabled" : "Manual"}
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
        <Card className="gap-3 rounded-[18px] border border-border bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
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

        <Card className="gap-3 rounded-[18px] border border-border bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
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
