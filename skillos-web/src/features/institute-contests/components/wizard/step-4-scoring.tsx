"use client";

import {
  Award,
  Check,
  CheckCircle2,
  Eye,
  Medal,
  Pencil,
  Scale,
  ShieldCheck,
  Timer,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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

const PREVIEW_STANDINGS = [
  { rank: 1, name: "Aarav Sharma", roll: "BT24-CS-004", pts: "400 pts", time: "1h 14m pen." },
  { rank: 2, name: "Priya Sundaram", roll: "BT24-IT-019", pts: "380 pts", time: "1h 32m pen." },
  { rank: 3, name: "Rohan Mukherjee", roll: "BT24-ECE-041", pts: "350 pts", time: "1h 40m pen." },
  { rank: 4, name: "Devansh Kapoor", roll: "BT24-CS-088", pts: "320 pts", time: "2h 05m pen." },
];

const RANK_BADGE_STYLE: Record<number, string> = {
  1: "bg-amber-100 text-amber-700",
  2: "bg-muted text-muted-foreground",
  3: "bg-orange-100 text-orange-700",
  4: "bg-brand-tint text-brand",
};

export function Step4Scoring({ state, onChange }: Step4Props) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 8 cols */}
      <div className="flex flex-col gap-5 lg:col-span-8">
        {/* 01 Ranking & Scoring Model */}
        <Card className="gap-4 rounded-[18px] border border-border bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand font-mono text-xs font-bold text-white">
              01
            </span>
            <div>
              <CardTitle className="text-[15px] font-bold text-foreground">
                Ranking &amp; Scoring Model
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Select the mathematical model dictating candidate placement and tie resolutions.
              </p>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3 p-0">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {SCORING_OPTIONS.map((opt) => {
                const selected = state.scoringStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        scoringStyle: opt.id,
                        scoringModel: opt.id === "icpc" ? "icpc" : "ioi",
                      })
                    }
                    className={cn(
                      "flex flex-col justify-between rounded-[14px] border p-4 text-left transition-all cursor-pointer",
                      selected
                        ? "border-[1.5px] border-brand bg-brand-tint/70 shadow-2xs"
                        : "border-border bg-white hover:border-border",
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                          <Trophy className="size-3.5 shrink-0 text-brand" />
                          {opt.title}
                        </span>
                        {selected && (
                          <CheckCircle2 className="size-4 shrink-0 fill-brand text-white" />
                        )}
                      </div>
                      <span
                        className={cn(
                          "mt-2.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                          selected
                            ? "bg-brand text-white"
                            : "bg-brand-tint text-brand",
                        )}
                      >
                        {opt.tag}
                      </span>
                      <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
                        {opt.desc}
                      </p>
                    </div>
                    <p
                      className={cn(
                        "mt-3 border-t pt-2 text-[10px] font-bold",
                        selected
                          ? "border-brand/25 text-brand"
                          : "border-border/60 text-muted-foreground",
                      )}
                    >
                      {opt.footer}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-[12px] border border-border bg-muted/40 p-3.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                  <Scale className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">Tie-Break Rule</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    Deterministic rule when candidates finish with identical net points.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-[12px] border border-border bg-muted/40 p-3.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                  <Timer className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">Submission Timestamp</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    Earliest cumulative timestamp for last accepted problem wins ties.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 02 Leaderboard Visibility & Freeze */}
        <Card className="gap-4 rounded-[18px] border border-border bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand font-mono text-xs font-bold text-white">
              02
            </span>
            <div>
              <CardTitle className="text-[15px] font-bold text-foreground">
                Leaderboard Visibility &amp; Freeze
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Configure candidate transparency, auditorium projection views, and anti-gaming
                controls.
              </p>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-2.5 p-0">
            {[
              {
                key: "realTimeLeaderboard" as const,
                title: "Enable Real-Time Student Leaderboard",
                badge: "✓ Active",
                badgeStyle: "bg-emerald-50 text-emerald-600",
                desc: "Live scores streamed to registered participant consoles, web monitors, and proctor auditorium display walls.",
                checked: state.realTimeLeaderboard,
              },
              {
                key: "freezeLeaderboard" as const,
                title: "Freeze Leaderboard in Final 20 Minutes",
                badge: "Suspense Mode",
                badgeStyle: "bg-amber-50 text-amber-700",
                desc: "Locks public standings 20 mins prior to contest end. Solves during the freeze remain pending until closing gala.",
                checked: state.freezeLeaderboard,
              },
              {
                key: "anonymousHandles" as const,
                title: "Anonymous Display Handles",
                badge: "Standard Real Names",
                badgeStyle: "bg-white text-muted-foreground border border-border",
                desc: "Option to show student roll numbers instead of real names to prevent inter-college cohort bias.",
                checked: state.anonymousHandles,
              },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 rounded-[12px] border border-border/70 bg-muted/40 px-4 py-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold text-foreground">{row.title}</p>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                        row.badgeStyle,
                      )}
                    >
                      {row.badge}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{row.desc}</p>
                </div>
                <Switch
                  checked={row.checked}
                  onCheckedChange={(val) => onChange({ [row.key]: val })}
                  aria-label={row.title}
                  className="shrink-0 data-checked:bg-brand"
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 03 Student Certification & Badges */}
        <Card className="gap-4 rounded-[18px] border border-border bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand font-mono text-xs font-bold text-white">
              03
            </span>
            <div>
              <CardTitle className="text-[15px] font-bold text-foreground">
                Student Certification &amp; Badges
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Configure automated milestone credential issuance, quota distributions, and university
                credentials.
              </p>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-4 p-0">
            <div className="flex items-center justify-between gap-4 rounded-[12px] border border-border/70 bg-muted/40 px-4 py-3.5">
              <div>
                <p className="text-xs font-bold text-foreground">
                  Auto-issue Verified Certificate of Excellence
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Generates cryptographically signed credential badges immediately upon official rank
                  ratification.
                </p>
              </div>
              <Switch
                checked={state.autoIssueCertificate}
                onCheckedChange={(val) => onChange({ autoIssueCertificate: val })}
                aria-label="Auto-issue Verified Certificate of Excellence"
                className="shrink-0 data-checked:bg-brand"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  title: "Gold Medalist",
                  ranks: "Ranks 1 – 3",
                  bg: "border-amber-200 bg-amber-50",
                  iconBg: "bg-amber-100 text-amber-600",
                  pill: "Direct Grant",
                  pillStyle: "bg-amber-100 text-amber-700",
                  quota: "Quota: 3 students",
                  perks: ["Certificate of Honor", "Elite Champion Badge", "Research Grant Priority"],
                },
                {
                  title: "Silver Medalist",
                  ranks: "Ranks 4 – 10",
                  bg: "border-brand/25 bg-muted/30",
                  iconBg: "bg-muted text-muted-foreground",
                  pill: "Automated",
                  pillStyle: "bg-brand-tint text-brand",
                  quota: "Quota: 7 students",
                  perks: ["Certificate of Merit", "Silver Badge Profile Icon", "Cloud Lab Credits ($100)"],
                },
                {
                  title: "Bronze Medalist",
                  ranks: "Ranks 11 – 25",
                  bg: "border-orange-200 bg-orange-50",
                  iconBg: "bg-orange-100 text-orange-600",
                  pill: "Automated",
                  pillStyle: "bg-brand-tint text-brand",
                  quota: "Quota: 15 students",
                  perks: ["Certificate of Commendation", "Bronze Badge on Portal", "Pro Dev Library Pass"],
                },
              ].map((tier) => (
                <div
                  key={tier.title}
                  className={cn("flex flex-col justify-between rounded-[14px] border p-3.5", tier.bg)}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-full",
                          tier.iconBg,
                        )}
                      >
                        <Medal className="size-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-foreground">{tier.title}</p>
                        <p className="text-[10px] font-medium text-muted-foreground">{tier.ranks}</p>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-[11px] text-muted-foreground">
                      {tier.perks.map((perk) => (
                        <li key={perk} className="flex items-center gap-1.5">
                          <Check className="size-3 shrink-0 text-brand" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3 border-t border-black/5 pt-2.5 text-center">
                    <span
                      className={cn(
                        "inline-block w-full rounded-full py-1 text-[10px] font-semibold",
                        tier.pillStyle,
                      )}
                    >
                      {tier.pill}
                    </span>
                    <p className="mt-1.5 text-[10px] font-medium text-muted-foreground">{tier.quota}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 rounded-[14px] border border-border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                    <Award className="size-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">
                      Certificate of Completion Benchmark
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Minimum problem solution accuracy required for general candidates to download
                      participation credential.
                    </p>
                  </div>
                </div>
                <input
                  type="range"
                  min={30}
                  max={90}
                  step={5}
                  value={state.completionBenchmark}
                  aria-label="Completion benchmark"
                  aria-valuetext={`${state.completionBenchmark}%`}
                  onChange={(e) => onChange({ completionBenchmark: Number(e.target.value) })}
                  className="mt-3 w-full accent-brand"
                />
                <div className="mt-1 flex items-center justify-between text-[10px] font-medium text-muted-foreground">
                  <span>30% (Standard Minimum)</span>
                  <span className="font-bold text-brand">
                    {state.completionBenchmark}% Benchmark
                  </span>
                  <span>90% (Strict Distinction)</span>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-center justify-center rounded-[12px] bg-brand px-5 py-3 text-white shadow-xs">
                <span className="font-mono text-2xl font-extrabold tabular-nums">
                  {state.completionBenchmark}%
                </span>
                <span className="text-[10px] font-medium text-white/90">Min. Accuracy</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right 4 cols */}
      <div className="flex flex-col gap-4 lg:col-span-4">
        {/* Live Standings Preview */}
        <Card className="gap-3 rounded-[18px] border border-border bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex items-center gap-2 text-[13px] font-bold text-foreground">
            <span className="size-2 rounded-full bg-emerald-500" />
            Live Standings Preview
          </div>
          <div className="flex flex-col gap-2">
            {PREVIEW_STANDINGS.map((row) => (
              <div
                key={row.rank}
                className="flex items-center justify-between rounded-[12px] border border-border/70 bg-muted/40 px-3 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full font-mono text-[11px] font-bold",
                      RANK_BADGE_STYLE[row.rank] ?? "bg-brand-tint text-brand",
                    )}
                  >
                    {row.rank}
                  </span>
                  <div>
                    <p className="font-bold text-foreground">{row.name}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{row.roll}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-brand">{row.pts}</p>
                  <p className="text-[10px] text-muted-foreground">{row.time}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Certificate Mockup */}
        <Card className="gap-3.5 rounded-[18px] border border-border bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex items-center gap-2 text-[14px] font-bold text-foreground">
            <Award className="size-4 text-brand" />
            Certificate Mockup
          </div>

          <div className="rounded-[12px] bg-brand-tint p-2.5">
            <div className="relative rounded-[9px] border border-border bg-white px-4 pt-5 pb-4 text-center">
              {/* Top-right Gold Ribbon Seal */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/contests/cert-gold-seal.svg"
                alt=""
                width={37}
                height={46}
                className="pointer-events-none absolute top-2 right-1.5 h-[46px] w-[37px]"
              />

              {/* Top Brand Header */}
              <div className="flex items-center justify-start gap-2.5 pr-8 text-left">
                <div className="flex items-center gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/contests/cert-skillos-mark.svg"
                    alt="Skill OS"
                    width={20}
                    height={20}
                    className="size-5 shrink-0"
                  />
                  <span className="text-[12.5px] font-bold text-foreground">Skill OS</span>
                </div>
                <div className="border-l border-border pl-2.5 text-[9.5px] leading-[10.5px] font-bold text-brand">
                  <p>TECHLEARNS</p>
                  <p>UNIVERSITY</p>
                </div>
              </div>

              <p className="mt-4 text-[9.5px] font-bold uppercase tracking-[0.11em] text-brand">
                Official Accreditation
              </p>

              {/* Title with Laurels */}
              <div className="mt-1.5 flex items-center justify-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/contests/cert-laurel-left.svg"
                  alt=""
                  width={14}
                  height={36}
                  className="h-9 w-3.5 shrink-0"
                />
                <p className="text-[18px] leading-[22px] font-extrabold tracking-tight text-foreground">
                  CERTIFICATE OF
                  <br />
                  EXCELLENCE
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/contests/cert-laurel-right.svg"
                  alt=""
                  width={14}
                  height={36}
                  className="h-9 w-3.5 shrink-0"
                />
              </div>

              <p className="mt-2.5 text-[10.5px] leading-[14px] text-muted-foreground">
                Awarded for outstanding algorithmic performance in{" "}
                {state.seriesName || "TechLearns Competitive Collegiate League 2025"}.
              </p>

              <div className="mt-3.5 rounded-[8px] border border-brand/45 bg-muted/40 px-3 py-2.5">
                <p className="font-mono text-[11.5px] font-bold tracking-wide text-brand">
                  [ CANDIDATE NAME ]
                </p>
                <p className="mt-0.5 text-[10.5px] leading-[13px] text-muted-foreground">
                  Rank 1st Place • Collegiate Algorithmic Cup
                </p>
              </div>

              {/* Bottom Registry Row */}
              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/contests/cert-registry-qr.svg"
                    alt=""
                    width={13}
                    height={13}
                    className="size-3.5 shrink-0"
                  />
                  <div className="text-[8px] leading-[10px] text-muted-foreground">
                    <p>TL-TECH-9921</p>
                    <p>Registry</p>
                  </div>
                </div>
                <span className="rounded-full bg-muted/40 px-3 py-1.5 text-[10.5px] font-semibold text-brand">
                  EduChain Registry
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="h-7 gap-1.5 px-1 text-xs font-semibold text-brand hover:bg-brand-tint/60 cursor-pointer"
              onClick={() => toast.info("Preview only — Certificate PDF export coming soon.")}
            >
              <Eye className="size-3.5" />
              Preview Full PDF
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="h-7 gap-1.5 px-1 text-xs font-semibold text-brand hover:bg-brand-tint/60 cursor-pointer"
              onClick={() => toast.info("Preview only — Certificate template customization coming soon.")}
            >
              <Pencil className="size-3" />
              Edit Design
            </Button>
          </div>
        </Card>

        {/* Anti-Plagiarism & Code Review */}
        <Card className="rounded-[18px] border border-border bg-white p-4 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
              <ShieldCheck className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">
                Anti-Plagiarism &amp; Code Review
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Final leaderboards and medal allocation will enter a mandatory 2-hour MOSS
                algorithmic code similarity scan prior to final credential release.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
