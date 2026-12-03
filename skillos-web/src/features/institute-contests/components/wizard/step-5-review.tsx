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
import { type ContestWizardState, WIZARD_COHORTS } from "./contest-wizard-types";

interface Step5Props {
  state: ContestWizardState;
  onJumpToStep: (step: number) => void;
}

export function Step5Review({ state, onJumpToStep }: Step5Props) {
  const selectedCohorts = WIZARD_COHORTS.filter((c) =>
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
      valueClass: "font-semibold text-[#16163A]",
    },
    {
      icon: Monitor,
      label: "Execution Mode",
      value: "Online (Auto-Submission)",
      valueClass: "font-semibold text-[#16163A]",
    },
    {
      icon: Star,
      label: "Total Points",
      value: String(totalPoints),
      valueClass: "font-mono font-bold text-[#16163A]",
    },
    {
      icon: Clock,
      label: "Est. Duration",
      value: `${state.durationMinutes} Minutes`,
      valueClass: "font-semibold text-[#16163A]",
    },
    {
      icon: Users,
      label: "Participants",
      value: `${totalTargeted} (${selectedCohorts.map((c) => c.shortLabel).join(" & ") || "All Cohorts"})`,
      valueClass: "font-semibold tabular-nums text-[#16163A]",
    },
    {
      icon: ShieldCheck,
      label: "Integrity Grade",
      value:
        state.fullScreenEnforcement && state.aiPlagiarismScan
          ? "Strict (Tier A+)"
          : "Standard",
      valueClass: "font-semibold text-[#059669]",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Main Contest Summary Container */}
      <Card className="gap-4 rounded-[18px] border border-[#EDEBF8] bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <h2 className="text-[16px] font-bold text-[#16163A]">Contest Summary</h2>
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E4F0] bg-[#F7F8FE] px-3.5 py-1.5 text-xs font-medium text-[#5B5F7A] transition-colors hover:border-[#C5CAE6] hover:text-[#16163A] cursor-pointer"
          >
            <span>Contest ID:</span>
            <span className="font-mono font-bold text-[#16163A]">{state.contestCode}</span>
            <Copy className="size-3.5 text-[#5B5F7A]" />
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          {/* 1. Basic Info & Audience */}
          <div className="rounded-[14px] border border-[#EDEBF8] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
                  <Info className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#16163A]">1. Basic Info &amp; Audience</h3>
                  <p className="text-[11px] text-[#5B5F7A]">
                    Contest identity, description, domains, and target cohorts.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(1)}
                className="h-8 gap-1.5 rounded-lg border-[#DCE3FD] bg-[#ECF1FE]/80 px-3 text-xs font-semibold text-[#3346C9] hover:bg-[#DCE3FD]/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#F1F0FA] pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Contest Name</p>
                <p className="mt-0.5 font-bold text-[#16163A]">{state.title}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Target Cohort</p>
                <p className="mt-0.5 font-semibold text-[#16163A]">
                  {selectedCohorts.map((c) => c.shortLabel).join(", ") || "All Cohorts"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Student Pool</p>
                <p className="mt-0.5 font-bold tabular-nums text-[#16163A]">
                  {totalTargeted} Enrolled
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Competency Tier</p>
                <span className="mt-0.5 inline-block rounded-full bg-[#ECF1FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#3346C9]">
                  {state.competencyTier}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Schedule & Proctoring */}
          <div className="rounded-[14px] border border-[#EDEBF8] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
                  <Calendar className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#16163A]">2. Schedule &amp; Proctoring</h3>
                  <p className="text-[11px] text-[#5B5F7A]">
                    Time window, duration, and security configurations.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(2)}
                className="h-8 gap-1.5 rounded-lg border-[#DCE3FD] bg-[#ECF1FE]/80 px-3 text-xs font-semibold text-[#3346C9] hover:bg-[#DCE3FD]/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#F1F0FA] pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Execution Window</p>
                <p className="mt-0.5 font-bold text-[#16163A]">{formattedWindow} IST</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Duration</p>
                <p className="mt-0.5 font-bold tabular-nums text-[#16163A]">
                  {state.durationMinutes} Minutes
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Session Type</p>
                <p className="mt-0.5 font-semibold text-[#16163A]">{state.sessionType}</p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Security &amp; Proctoring</p>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {state.fullScreenEnforcement && (
                    <span className="rounded-full bg-[#ECF1FE] px-2 py-0.5 text-[10px] font-semibold text-[#3346C9]">
                      Full-Screen Lock
                    </span>
                  )}
                  {state.tabSwitchMonitor && (
                    <span className="rounded-full bg-[#ECF1FE] px-2 py-0.5 text-[10px] font-semibold text-[#3346C9]">
                      Tab Monitor
                    </span>
                  )}
                  {state.aiPlagiarismScan && (
                    <span className="rounded-full bg-[#ECF1FE] px-2 py-0.5 text-[10px] font-semibold text-[#3346C9]">
                      AST
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Challenges & Problems */}
          <div className="rounded-[14px] border border-[#EDEBF8] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
                  <Code2 className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#16163A]">3. Challenges &amp; Problems</h3>
                  <p className="text-[11px] text-[#5B5F7A]">
                    Problem set, point distribution, and difficulty configuration.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(3)}
                className="h-8 gap-1.5 rounded-lg border-[#DCE3FD] bg-[#ECF1FE]/80 px-3 text-xs font-semibold text-[#3346C9] hover:bg-[#DCE3FD]/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#F1F0FA] pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Total Problems</p>
                <p className="mt-0.5 font-bold tabular-nums text-[#16163A]">
                  {state.problems.length} Problems
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Total Points</p>
                <p className="mt-0.5 font-bold tabular-nums text-[#16163A]">
                  {totalPoints} Points
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Difficulty Spectrum</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 font-medium text-[#16163A]">
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2 rounded-full bg-[#10B981]" />
                    {easyCount} Easy
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2 rounded-full bg-[#F59E0B]" />
                    {medCount} Med
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="size-2 rounded-full bg-[#EF4444]" />
                    {hardCount} Hard
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Attached Problems</p>
                <p className="mt-0.5 truncate font-semibold text-[#16163A]">
                  {state.problems.map((p) => p.title.split("–")[0].trim()).join(", ")}
                </p>
              </div>
            </div>
          </div>

          {/* 4. Scoring & Rewards */}
          <div className="rounded-[14px] border border-[#EDEBF8] bg-white p-4 shadow-[0px_2px_10px_0px_rgba(79,47,224,0.03)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
                  <Trophy className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#16163A]">4. Scoring &amp; Rewards</h3>
                  <p className="text-[11px] text-[#5B5F7A]">
                    Ranking model, leaderboard, and recognition settings.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onJumpToStep(4)}
                className="h-8 gap-1.5 rounded-lg border-[#DCE3FD] bg-[#ECF1FE]/80 px-3 text-xs font-semibold text-[#3346C9] hover:bg-[#DCE3FD]/70 cursor-pointer"
              >
                <Pencil className="size-3" />
                Edit
              </Button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#F1F0FA] pt-3 sm:grid-cols-4 text-xs">
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Ranking Model</p>
                <span className="mt-0.5 inline-block rounded-full bg-[#ECF1FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#3346C9]">
                  {state.scoringStyle === "icpc"
                    ? "Standard ICPC Style"
                    : state.scoringStyle === "accuracy"
                      ? "Score & Accuracy"
                      : "Pass-or-Fail"}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Leaderboard</p>
                <span className="mt-0.5 inline-block rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                  {state.realTimeLeaderboard ? "✓ Enabled" : "Hidden"}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Rewards &amp; Badges</p>
                <p className="mt-0.5 font-semibold text-[#16163A]">
                  Gold (1–3) • Silver (4–10) • Bronze (11–25)
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#5B5F7A]">Certificate</p>
                <span className="mt-0.5 inline-block rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                  {state.autoIssueCertificate ? "✓ Auto-Issue Enabled" : "Manual"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Ready to Launch Banner */}
      <div className="flex items-center gap-3.5 rounded-[16px] border border-[#A7F3D0] bg-[#ECFDF5] px-5 py-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-white">
          <Check className="size-5 stroke-[2.5]" />
        </div>
        <div>
          <p className="text-[15px] font-bold text-[#065F46]">Ready to Launch!</p>
          <p className="text-xs text-[#047857]">
            All 4 stages are completed and validated. You can now publish the contest.
          </p>
        </div>
      </div>

      {/* Bottom 2-Card Overview & Final Checks */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="gap-3 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <h3 className="text-sm font-bold text-[#16163A]">Contest Overview</h3>
          <div className="flex flex-col gap-1 text-xs">
            {overviewRows.map((row, idx) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2.5",
                    idx % 2 === 0 ? "bg-[#F7F8FE]" : "bg-white",
                  )}
                >
                  <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                    <Icon className="size-3.5 text-[#3346C9]" />
                    {row.label}
                  </span>
                  <span className={row.valueClass}>{row.value}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="gap-3 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <h3 className="text-sm font-bold text-[#16163A]">Final Checks</h3>
          <ul className="divide-y divide-[#F1F0FA] text-xs font-medium text-[#16163A]">
            {[
              "Contest details & target audience configured",
              "Time window & proctoring rules set",
              "Problem set & scoring weight defined",
              "Ranking, leaderboard & rewards configured",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-white">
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
