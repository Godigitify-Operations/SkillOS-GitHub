"use client";

import { useState, useRef, useEffect } from "react";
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
  Copy,
  History,
} from "lucide-react";
import { toast } from "sonner";
import type { CodeStudioRunResponse } from "@/services/code-studio-api";
import { cn } from "@/lib/utils";

export type ConsoleViewState = "normal" | "expanded" | "collapsed";

export interface RunHistoryEntry {
  id: string;
  timestamp: string;
  language: string;
  result: CodeStudioRunResponse;
}

interface CompilerOutputPanelProps {
  viewState: ConsoleViewState;
  onViewStateChange: (state: ConsoleViewState) => void;
  stdin: string;
  onStdinChange: (value: string) => void;
  runResult: CodeStudioRunResponse | null;
  runHistory?: RunHistoryEntry[];
  onSelectHistory?: (entry: RunHistoryEntry) => void;
  onClearHistory?: () => void;
  onClearOutput: () => void;
  isRunning?: boolean;
  isDark?: boolean;
}

export function CompilerOutputPanel({
  viewState,
  onViewStateChange,
  stdin,
  onStdinChange,
  runResult,
  runHistory = [],
  onSelectHistory,
  onClearHistory,
  onClearOutput,
  isRunning,
  isDark = false,
}: CompilerOutputPanelProps) {
  const [activeTab, setActiveTab] = useState<"terminal" | "history">("terminal");
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [stdinHeightPercent, setStdinHeightPercent] = useState(26);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDraggingSplit) return;

    const handleMouseMove = (e: MouseEvent) => {
      const container = bodyRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.height <= 0) return;

      const bottomPx = rect.bottom - e.clientY;
      const nextPercent = (bottomPx / rect.height) * 100;
      setStdinHeightPercent(Math.min(60, Math.max(15, nextPercent)));
    };

    const handleMouseUp = () => setIsDraggingSplit(false);

    document.body.style.userSelect = "none";
    document.body.style.cursor = "row-resize";
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingSplit]);

  const handleCopyOutput = async () => {
    if (!runResult) return;
    const text = [runResult.compileOutput, runResult.stderr, runResult.stdout]
      .filter(Boolean)
      .join("\n");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOutput(true);
      toast.success("Output copied to clipboard");
      window.setTimeout(() => setCopiedOutput(false), 1800);
    } catch {
      toast.error("Failed to copy output");
    }
  };

  if (viewState === "collapsed") {
    return (
      <div
        className={cn(
          "flex h-10 lg:h-full lg:w-10 shrink-0 flex-row lg:flex-col items-center justify-between border-t lg:border-t-0 lg:border-l px-3 lg:px-0 lg:py-3",
          isDark
            ? "border-studio-panel-border bg-studio-card-header text-slate-200"
            : "border-slate-200 bg-[#F8FAFC] text-slate-700"
        )}
      >
        <button
          type="button"
          onClick={() => onViewStateChange("normal")}
          className={cn(
            "flex items-center gap-2 lg:flex-col lg:gap-3 text-xs font-semibold transition-colors cursor-pointer",
            isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
          )}
          title="Expand Terminal"
          aria-label="Expand Terminal"
        >
          <PanelRightOpen className={cn("size-4 shrink-0", isDark ? "text-purple-300" : "text-ai-accent")} />
          <span className="lg:[writing-mode:vertical-rl] lg:rotate-180 tracking-wide">
            Terminal
          </span>
        </button>

        {runResult && (
          <span
            className={`size-2 rounded-full ${
              runResult.verdict === "Accepted" ? "bg-emerald-500" : "bg-rose-500"
            }`}
            title={runResult.verdict}
          />
        )}
      </div>
    );
  }

  const isExpanded = viewState === "expanded";
  const hasOutputText = Boolean(
    runResult && (runResult.stdout || runResult.stderr || runResult.compileOutput)
  );

  const iconBtnCls = isDark
    ? "flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-studio-control-hover hover:text-slate-200 transition-colors cursor-pointer"
    : "flex size-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer";

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden",
        isDark ? "bg-[#0E0C1D] text-slate-200" : "bg-white text-slate-800"
      )}
    >
      {/* Terminal Header Bar */}
      <div
        className={cn(
          "flex h-12 shrink-0 items-center justify-between border-b px-2.5 sm:px-3 text-xs font-semibold",
          isDark
            ? "border-studio-panel-border bg-studio-card-header"
            : "border-slate-200 bg-[#F8FAFC]"
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Terminal / History Tabs */}
          <button
            type="button"
            onClick={() => setActiveTab("terminal")}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === "terminal"
                ? isDark
                  ? "bg-studio-control text-white"
                  : "bg-white text-slate-900 border border-slate-200/80 shadow-2xs"
                : isDark
                  ? "text-slate-400 hover:text-slate-200"
                  : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Terminal className={cn("size-3.5 shrink-0", isDark ? "text-purple-300" : "text-ai-accent")} />
            <span>Terminal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === "history"
                ? isDark
                  ? "bg-studio-control text-white"
                  : "bg-white text-slate-900 border border-slate-200/80 shadow-2xs"
                : isDark
                  ? "text-slate-400 hover:text-slate-200"
                  : "text-slate-500 hover:text-slate-900"
            )}
          >
            <History className="size-3.5 shrink-0" />
            <span className="hidden sm:inline">History</span>
            {runHistory.length > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] font-medium",
                  isDark ? "bg-white/10 text-slate-300" : "bg-slate-200/80 text-slate-600"
                )}
              >
                {runHistory.length}
              </span>
            )}
          </button>

          {activeTab === "terminal" && runResult && (
            <span
              className={`ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold border ${
                runResult.verdict === "Accepted"
                  ? isDark
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : isDark
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    : "bg-rose-50 text-rose-700 border-rose-200"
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

          {activeTab === "terminal" && runResult && (
            <div
              className={cn(
                "hidden md:flex items-center gap-2.5 text-[11px] font-normal ml-1",
                isDark ? "text-slate-400" : "text-slate-500"
              )}
            >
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

        {/* Right Controls: Copy, Clear, Expand/Restore, Collapse */}
        <div className="flex items-center gap-1 shrink-0">
          {activeTab === "terminal" && hasOutputText && (
            <button
              type="button"
              onClick={handleCopyOutput}
              className={iconBtnCls}
              title="Copy output"
              aria-label="Copy output"
            >
              {copiedOutput ? (
                <Check className="size-3.5 text-emerald-500" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </button>
          )}

          {activeTab === "terminal" && runResult && (
            <button
              type="button"
              onClick={onClearOutput}
              className={iconBtnCls}
              title="Clear terminal"
              aria-label="Clear terminal"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}

          {activeTab === "history" && runHistory.length > 0 && onClearHistory && (
            <button
              type="button"
              onClick={onClearHistory}
              className={iconBtnCls}
              title="Clear history"
              aria-label="Clear history"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onViewStateChange(isExpanded ? "normal" : "expanded")}
            className={iconBtnCls}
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
            className={iconBtnCls}
            title="Collapse Terminal"
            aria-label="Collapse Terminal"
          >
            <PanelRightClose className="size-4" />
          </button>
        </div>
      </div>

      {activeTab === "history" ? (
        <div
          className={cn(
            "flex-1 min-h-0 overflow-y-auto p-3",
            isDark && "custom-dark-scrollbar"
          )}
        >
          {runHistory.length === 0 ? (
            <p className={cn("py-6 text-center font-mono text-xs", isDark ? "text-slate-500" : "text-slate-400")}>
              No runs yet. Execute code to see your history.
            </p>
          ) : (
            <div className="space-y-2">
              {runHistory.map((entry) => {
                const isOk = entry.result.verdict === "Accepted";
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onSelectHistory?.(entry);
                      setActiveTab("terminal");
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                      isDark
                        ? "border-studio-panel-border bg-studio-card-header/60 hover:bg-studio-control"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          isOk ? "bg-emerald-500" : "bg-rose-500"
                        )}
                      />
                      <span className={cn("truncate font-semibold", isDark ? "text-slate-200" : "text-slate-800")}>
                        {entry.result.verdict}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[10px] uppercase",
                          isDark ? "bg-white/5 text-slate-400" : "bg-slate-200/80 text-slate-600"
                        )}
                      >
                        {entry.language}
                      </span>
                    </div>

                    <div className={cn("flex items-center gap-2.5 shrink-0 font-mono text-[10px]", isDark ? "text-slate-400" : "text-slate-500")}>
                      <span>{entry.result.runtimeMs}ms</span>
                      <span>{(entry.result.memoryKb / 1024).toFixed(1)}MB</span>
                      <span className={isDark ? "text-slate-500" : "text-slate-400"}>{entry.timestamp}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div ref={bodyRef} className="flex flex-1 min-h-0 flex-col overflow-hidden">
          {/* Output Stream (Resizable, defaults to ~74% height) */}
          <div
            className={cn(
              "flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 font-mono text-xs space-y-2.5",
              isDark && "custom-dark-scrollbar"
            )}
          >
            {isRunning ? (
              <p className={isDark ? "text-slate-400" : "text-slate-500"}>$ running...</p>
            ) : !runResult ? (
              <p className={isDark ? "text-slate-500" : "text-slate-400"}>
                $ Click &quot;Run Code&quot; or press Ctrl+Enter to execute your program.
              </p>
            ) : (
              <>
                {runResult.compileOutput && (
                  <pre className={cn("whitespace-pre-wrap break-words", isDark ? "text-amber-300" : "text-amber-700")}>
                    {runResult.compileOutput}
                  </pre>
                )}

                {runResult.stderr && (
                  <pre className={cn("whitespace-pre-wrap break-words", isDark ? "text-rose-300" : "text-rose-600")}>
                    {runResult.stderr}
                  </pre>
                )}

                {runResult.stdout ? (
                  <pre className={cn("whitespace-pre-wrap break-words", isDark ? "text-slate-100" : "text-slate-900")}>
                    {runResult.stdout}
                  </pre>
                ) : (
                  !runResult.stderr &&
                  !runResult.compileOutput && (
                    <p className={isDark ? "text-slate-500" : "text-slate-400"}>
                      (Process exited with no output)
                    </p>
                  )
                )}
              </>
            )}
          </div>

          {/* Horizontal Resizable Splitter between Output and stdin */}
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize input panel"
            onMouseDown={() => setIsDraggingSplit(true)}
            className={cn(
              "flex h-1.5 shrink-0 cursor-row-resize items-center justify-center border-y transition-colors",
              isDraggingSplit
                ? "border-ai-accent bg-ai-accent"
                : isDark
                  ? "border-studio-panel-border bg-studio-card-header hover:bg-ai-accent/70"
                  : "border-slate-200 bg-slate-100 hover:bg-ai-accent/40"
            )}
          >
            <div className={cn("h-0.5 w-8 rounded-full", isDark ? "bg-slate-500/70" : "bg-slate-400/70")} />
          </div>

          {/* Bottom Stdin Input Area */}
          <div
            style={{ height: `${stdinHeightPercent}%` }}
            className={cn(
              "flex min-h-[84px] shrink-0 flex-col px-3.5 py-2",
              isDark ? "bg-studio-card-header/50" : "bg-[#F8FAFC]"
            )}
          >
            <div className="mb-1 flex shrink-0 items-center justify-between">
              <span className={cn("font-mono text-[11px] font-medium", isDark ? "text-slate-400" : "text-slate-500")}>
                stdin &gt;
              </span>
              {stdin.length > 0 && (
                <button
                  type="button"
                  onClick={() => onStdinChange("")}
                  className={cn(
                    "text-[11px] transition-colors cursor-pointer",
                    isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              value={stdin}
              onChange={(e) => onStdinChange(e.target.value)}
              placeholder="Optional program input..."
              spellCheck={false}
              className={cn(
                "flex-1 min-h-0 w-full resize-none bg-transparent font-mono text-xs focus:outline-hidden",
                isDark
                  ? "text-slate-100 placeholder:text-slate-600 custom-dark-scrollbar"
                  : "text-slate-800 placeholder:text-slate-400"
              )}
            />
          </div>
        </div>
      )}
    </div>
  );
}
