"use client";

import {
  Clock,
  HardDrive,
  Terminal,
  Check,
  X,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Trash2,
} from "lucide-react";
import type { CodeStudioRunResponse } from "@/services/code-studio-api";

export type ConsoleViewState = "normal" | "expanded" | "collapsed";

interface CompilerOutputPanelProps {
  viewState: ConsoleViewState;
  onViewStateChange: (state: ConsoleViewState) => void;
  stdin: string;
  onStdinChange: (value: string) => void;
  runResult: CodeStudioRunResponse | null;
  onClearOutput: () => void;
  isRunning?: boolean;
}

export function CompilerOutputPanel({
  viewState,
  onViewStateChange,
  stdin,
  onStdinChange,
  runResult,
  onClearOutput,
  isRunning,
}: CompilerOutputPanelProps) {
  if (viewState === "collapsed") {
    return (
      <div className="flex h-10 lg:h-full lg:w-10 shrink-0 flex-row lg:flex-col items-center justify-between border-t lg:border-t-0 lg:border-l border-studio-panel-border bg-studio-card-header px-3 lg:px-0 lg:py-3 text-slate-200">
        <button
          type="button"
          onClick={() => onViewStateChange("normal")}
          className="flex items-center gap-2 lg:flex-col lg:gap-3 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          title="Expand Terminal"
          aria-label="Expand Terminal"
        >
          <PanelRightOpen className="size-4 text-purple-300 shrink-0" />
          <span className="lg:[writing-mode:vertical-rl] lg:rotate-180 tracking-wide">
            Terminal
          </span>
        </button>

        {runResult && (
          <span
            className={`size-2 rounded-full ${
              runResult.verdict === "Accepted" ? "bg-emerald-400" : "bg-rose-400"
            }`}
            title={runResult.verdict}
          />
        )}
      </div>
    );
  }

  const isExpanded = viewState === "expanded";

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0E0C1D] text-slate-200">
      {/* Terminal Header Bar */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header px-3 sm:px-4 text-xs font-semibold">
        <div className="flex items-center gap-2.5 min-w-0">
          <Terminal className="size-4 text-purple-300 shrink-0" />
          <span className="text-white">Terminal</span>

          {runResult && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold border ${
                runResult.verdict === "Accepted"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-rose-500/10 text-rose-400 border-rose-500/20"
              }`}
            >
              {runResult.verdict === "Accepted" ? (
                <Check className="size-3 stroke-[2.5]" />
              ) : (
                <X className="size-3 stroke-[2.5]" />
              )}
              <span className="truncate">{runResult.verdict}</span>
            </span>
          )}

          {runResult && (
            <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-normal text-slate-400 ml-1">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" />
                {runResult.runtimeMs} ms
              </span>
              <span className="inline-flex items-center gap-1">
                <HardDrive className="size-3" />
                {(runResult.memoryKb / 1024).toFixed(1)} MB
              </span>
            </div>
          )}
        </div>

        {/* Right Controls: Clear, Expand/Restore, Collapse */}
        <div className="flex items-center gap-1">
          {runResult && (
            <button
              type="button"
              onClick={onClearOutput}
              className="flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
              title="Clear terminal"
              aria-label="Clear terminal"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onViewStateChange(isExpanded ? "normal" : "expanded")}
            className="flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
            title={isExpanded ? "Restore split view" : "Expand Terminal"}
            aria-label={isExpanded ? "Restore split view" : "Expand Terminal"}
          >
            {isExpanded ? (
              <Minimize2 className="size-3.5" />
            ) : (
              <Maximize2 className="size-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onViewStateChange("collapsed")}
            className="flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
            title="Collapse Terminal"
            aria-label="Collapse Terminal"
          >
            <PanelRightClose className="size-4" />
          </button>
        </div>
      </div>

      {/* Simple Terminal Output Stream */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 font-mono text-xs custom-dark-scrollbar space-y-2.5">
        {isRunning ? (
          <p className="text-slate-400">$ running...</p>
        ) : !runResult ? (
          <p className="text-slate-500">
            $ Click &quot;Run Code&quot; to execute your program.
          </p>
        ) : (
          <>
            {runResult.compileOutput && (
              <pre className="whitespace-pre-wrap break-words text-amber-300">
                {runResult.compileOutput}
              </pre>
            )}

            {runResult.stderr && (
              <pre className="whitespace-pre-wrap break-words text-rose-300">
                {runResult.stderr}
              </pre>
            )}

            {runResult.stdout ? (
              <pre className="whitespace-pre-wrap break-words text-slate-100">
                {runResult.stdout}
              </pre>
            ) : (
              !runResult.stderr &&
              !runResult.compileOutput && (
                <p className="text-slate-500">(Process exited with no output)</p>
              )
            )}
          </>
        )}
      </div>

      {/* Simple Bottom Stdin Input Bar */}
      <div className="shrink-0 border-t border-studio-panel-border bg-studio-card-header/50 px-3.5 py-2.5">
        <div className="mb-1 flex items-center justify-between">
          <span className="font-mono text-[11px] text-slate-400">stdin &gt;</span>
          {stdin.length > 0 && (
            <button
              type="button"
              onClick={() => onStdinChange("")}
              className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <textarea
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          rows={2}
          placeholder="Optional program input..."
          spellCheck={false}
          className="w-full resize-none bg-transparent font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:outline-hidden custom-dark-scrollbar"
        />
      </div>
    </div>
  );
}
