"use client";

import {
  Activity,
  Award,
  CheckCircle2,
  EyeOff,
  Lock,
  Scale,
  Timer,
  Trophy,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { ContestWizardState, WizardScoringStyle } from "./contest-wizard-types";

interface Step4Props {
  state: ContestWizardState;
  onChange: (patch: Partial<ContestWizardState>) => void;
}

const SCORING_OPTIONS: {
  id: WizardScoringStyle;
  title: string;
  tag: string;
  desc: string;
  footer: string;
}[] = [
  {
    id: "icpc",
    title: "Standard ICPC Style",
    tag: "Collegiate Benchmark",
    desc: "Points assigned per accepted solution with +20 min accumulated penalty for unsuccessful attempts.",
    footer: "ACM / ICPC Compliant",
  },
  {
    id: "accuracy",
    title: "Score & Accuracy",
    tag: "Dynamic Multiplier",
    desc: "Problem weight (100–500 pts) based on difficulty tier, with linear submission speed bonus.",
    footer: "Hackathon Mode",
  },
  {
    id: "passfail",
    title: "Pass-or-Fail Benchmarking",
    tag: "Qualifying Exam",
    desc: "Binary passing criteria per problem. Candidate must satisfy 100% test suites to receive credit.",
    footer: "Assessment Mode",
  },
];

export function Step4Scoring({ state, onChange }: Step4Props) {
  return (
    <div className="flex flex-col gap-6">
      {/* 01 Ranking & Scoring Model */}
      <Card className="gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs">
        <CardHeader className="flex flex-row items-center gap-3.5 space-y-0 border-b border-border/60 p-0 pb-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-bold text-brand">
            01
          </span>
          <div>
            <CardTitle className="text-base font-bold text-foreground">
              Ranking &amp; Scoring Model
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Select how candidate placement and tie resolutions are calculated.
            </p>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 p-0">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {SCORING_OPTIONS.map((opt) => {
              const selected = state.scoringStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onChange({
                      scoringStyle: opt.id,
                      scoringModel: opt.id === "icpc" ? "icpc" : "ioi",
                    })
                  }
                  className={cn(
                    "flex flex-col gap-2.5 rounded-xl border p-4 text-left transition-all cursor-pointer",
                    selected
                      ? "border-brand bg-brand-soft/40 ring-2 ring-brand/20"
                      : "border-border/70 bg-muted/25 hover:bg-muted/40",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Trophy className="size-4 shrink-0 text-brand" />
                      {opt.title}
                    </span>
                    {selected && (
                      <CheckCircle2 className="size-4 shrink-0 fill-brand text-white" />
                    )}
                  </div>
                  <span
                    className={cn(
                      "w-fit rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      selected
                        ? "bg-brand text-white"
                        : "bg-brand-soft text-brand",
                    )}
                  >
                    {opt.tag}
                  </span>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-border/70 bg-muted/25 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Scale className="size-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">Tie-Break Rule</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Deterministic rule when candidates finish with identical net points.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Timer className="size-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">Submission Timestamp</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Earliest cumulative timestamp for last accepted problem wins ties.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 02 Leaderboard Visibility & Freeze */}
        <Card className="gap-0 rounded-2xl border border-border bg-card p-6 shadow-xs">
        <CardHeader className="flex flex-row items-center gap-3.5 space-y-0 border-b border-border/60 p-0 pb-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-bold text-brand">
            02
          </span>
          <div>
            <CardTitle className="text-base font-bold text-foreground">
              Leaderboard Visibility &amp; Freeze
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Configure candidate transparency, projection views, and anti-gaming controls.
            </p>
          </div>
        </CardHeader>

        <CardContent className="divide-y divide-border/60 p-0">
          {[
            {
              key: "realTimeLeaderboard" as const,
              icon: Activity,
              title: "Enable Real-Time Student Leaderboard",
              desc: "Show live rankings and scores to participants while the contest is running.",
              checked: state.realTimeLeaderboard,
            },
            {
              key: "freezeLeaderboard" as const,
              icon: Lock,
              title: "Freeze Leaderboard in Final 20 Minutes",
              desc: "Hides rank updates during the last 20 minutes until results are finalized.",
              checked: state.freezeLeaderboard,
            },
            {
              key: "anonymousHandles" as const,
              icon: EyeOff,
              title: "Anonymous Display Handles",
              desc: "Shows roll numbers instead of student names on the public leaderboard.",
              checked: state.anonymousHandles,
            },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 py-4 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <Icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{row.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{row.desc}</p>
                  </div>
                </div>
                <Switch
                  checked={row.checked}
                  onCheckedChange={(val) => onChange({ [row.key]: val })}
                  aria-label={row.title}
                  className="shrink-0 data-checked:bg-brand"
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* 03 Completion & Certificate */}
      <Card className="gap-0 rounded-2xl border border-border bg-card p-6 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 border-b border-border/60 p-0 pb-4">
          <div className="flex items-center gap-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-bold text-brand">
              03
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  Completion &amp; Certificate
                </CardTitle>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  Coming Soon
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Automated completion certificates will be available in an upcoming release.
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 pt-4">
          <div className="flex items-center justify-between gap-4 opacity-70">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Award className="size-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Auto-issue Completion Certificate
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Automatically issues a completion certificate to participants who meet the minimum score benchmark.
                </p>
              </div>
            </div>
            <Switch
              checked={false}
              disabled
              aria-label="Auto-issue Completion Certificate (Coming Soon)"
              className="shrink-0"
            />
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
