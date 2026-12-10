"use client";

import { useState } from "react";
import { CheckCircle2, Clock, HardDrive, Terminal, Check, X } from "lucide-react";
import type { TestCaseItem, ExecutionResult } from "@/features/code-studio/types/problem-solving";

interface Props {
  testCases: TestCaseItem[];
  result?: ExecutionResult | null;
  isRunning?: boolean;
}

/**
 * Test Cases & Submission Results Panel matching Figma Frame #452:1752 / Node #452:2106:
 * - Tab Bar: "Test Cases (4)" (active tab with #6C43F6 underline) & "Console / Output"
 * - Case Selector List: Case 1, Case 2, Case 3, Case 4
 * - Accepted Result Banner (#452:2132):
 *     - "Accepted" headline with green checkmark
 *     - Runtime: 56 ms (Beats 92% on this Platform in #34D399)
 *     - Memory: 16.4 MB (Beats 88% on this Platform)
 * - Input & Expected Output parameter comparison
 */
export function TestCasesPanel({ testCases, result, isRunning }: Props) {
  const [activeTab, setActiveTab] = useState<"testcases" | "console">("testcases");
  const [selectedCaseId, setSelectedCaseId] = useState(1);

  const activeCase = testCases.find((tc) => tc.id === selectedCaseId) || testCases[0];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-studio-panel-border bg-[#272252] text-slate-200 shadow-xl">
      {/* 1. Panel Tab Bar (#452:2107) */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header px-4 text-xs font-semibold">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab("testcases")}
            className={`flex h-10 items-center gap-2 border-b-2 transition-colors cursor-pointer px-1 ${
              activeTab === "testcases"
                ? "border-ai-accent text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <CheckCircle2 className="size-4 text-emerald-400" />
            <span>Test Cases ({testCases.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("console")}
            className={`flex h-10 items-center gap-2 border-b-2 transition-colors cursor-pointer px-1 ${
              activeTab === "console"
                ? "border-ai-accent text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Terminal className="size-4 text-slate-400" />
            <span>Console</span>
          </button>
        </div>

        {/* Status Pill in Header */}
        {result && (
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold border ${
                result.status === "Accepted"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-400 border-rose-500/20"
              }`}
            >
              {result.status === "Accepted" ? (
                <Check className="size-3 stroke-[2.5]" />
              ) : (
                <X className="size-3 stroke-[2.5]" />
              )}
              {result.status}
            </span>
          </div>
        )}
      </div>

      {/* 2. Main Content Area */}
      {activeTab === "testcases" ? (
        !activeCase ? (
          <div className="flex flex-1 min-h-0 items-center justify-center p-6 text-center text-xs text-slate-400">
            No test cases available yet.
          </div>
        ) : (
        <div className="flex flex-1 min-h-0 overflow-hidden p-3 sm:p-4 gap-3.5">
          {/* Left Column: Cases List (#452:2114) */}
          <div className="flex w-24 sm:w-28 shrink-0 flex-col gap-2 overflow-y-auto custom-dark-scrollbar">
            {testCases.map((tc) => {
              const isSelected = tc.id === activeCase.id;
              return (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => setSelectedCaseId(tc.id)}
                  className={`flex h-8 items-center justify-between rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "border border-studio-control-border bg-studio-control text-white shadow-xs"
                      : "border border-transparent bg-studio-card text-slate-400 hover:bg-studio-control-hover hover:text-slate-200"
                  }`}
                >
                  <span>{tc.label}</span>
                  {tc.passed !== undefined &&
                    (tc.passed ? (
                      <Check className="size-3.5 text-emerald-400 shrink-0 stroke-[2.5]" />
                    ) : (
                      <X className="size-3.5 text-rose-400 shrink-0 stroke-[2.5]" />
                    ))}
                </button>
              );
            })}
          </div>

          {/* Right Column: Accepted Result Card Banner (#452:2132) */}
          <div className="flex flex-1 min-h-0 flex-col overflow-y-auto rounded-lg border border-studio-control-border bg-studio-control p-3.5 sm:p-4 text-xs space-y-3 custom-dark-scrollbar">
            {/* Accepted Status Banner + Metrics */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-studio-panel-border pb-3">
              {/* Accepted Title */}
              <div className="flex items-center gap-2">
                <div className="flex size-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <CheckCircle2 className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold tracking-wide text-white">
                    {isRunning ? "Running tests..." : result?.status || "Ready"}
                  </h3>
                </div>
              </div>

              {/* Performance Metrics (#452:2140) */}
              {result && (
                <div className="flex items-center gap-4 sm:gap-6 border-l border-studio-panel-border pl-4">
                  {/* Runtime */}
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <Clock className="size-3 text-slate-400" />
                      <span className="font-bold text-white">{result.runtimeMs} ms</span>
                    </div>
                    <span className="text-[10px] text-emerald-400">
                      (Beats {result.runtimeBeatsPercent}% on this Platform)
                    </span>
                  </div>

                  {/* Memory */}
                  <div className="hidden sm:flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <HardDrive className="size-3 text-slate-400" />
                      <span className="font-bold text-white">{result.memoryMb} MB</span>
                    </div>
                    <span className="text-[10px] text-studio-accent-purple">
                      (Beats {result.memoryBeatsPercent}% on this Platform)
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Test Case Inputs & Output Details */}
            <div className="space-y-2 font-mono text-[11px] sm:text-xs">
              <div>
                <span className="text-slate-400 font-sans text-[11px]">Input nums: </span>
                <span className="text-studio-subtle">[{activeCase.input.nums.join(", ")}]</span>
              </div>
              <div>
                <span className="text-slate-400 font-sans text-[11px]">Input target: </span>
                <span className="text-studio-subtle">{activeCase.input.target}</span>
              </div>
              <div className="flex items-center gap-4 pt-1">
                <div>
                  <span className="text-slate-400 font-sans text-[11px]">Output: </span>
                  <span className="text-emerald-400 font-bold">
                    {activeCase.actualOutput ? `[${activeCase.actualOutput.join(", ")}]` : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-sans text-[11px]">Expected: </span>
                  <span className="text-slate-300">[{activeCase.expectedOutput.join(", ")}]</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        )
      ) : (
        /* Console Tab */
        <div className="flex-1 min-h-0 overflow-y-auto p-4 font-mono text-xs text-slate-300 space-y-3 custom-dark-scrollbar">
          <p className="text-slate-500">{"// Execution standard output and debug logs"}</p>
          <div className="rounded bg-studio-card p-3 text-slate-300">
            <span className="text-emerald-400">&gt;</span> python main.py
            <br />
            <span className="text-slate-400">All 4 test cases passed successfully.</span>
            <br />
            <span className="text-slate-400">Time: 0.056s | Memory: 16.4 MB</span>
          </div>
        </div>
      )}
    </div>
  );
}
