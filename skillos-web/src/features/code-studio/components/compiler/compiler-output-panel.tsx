"use client";

import { useState, useRef, useEffect } from "react";
import {
  Clock,
  HardDrive,
  Check,
  X,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Trash2,
  Copy,
  History,
  Terminal,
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
        className="flex h-10 lg:h-full lg:w-10 shrink-0 flex-row lg:flex-col items-center justify-between bg-[#06221B] px-3 lg:px-0 lg:py-3 text-white"
      >
        <button
          type="button"
          onClick={() => onViewStateChange("normal")}
          className="flex items-center gap-2 lg:flex-col lg:gap-3 text-xs font-semibold text-white/80 transition-colors hover:text-white cursor-pointer"
          title="Expand Terminal"
          aria-label="Expand Terminal"
        >
          <PanelRightOpen className="size-4 shrink-0 text-[#A7E8C9]" />
          <span className="lg:[writing-mode:vertical-rl] lg:rotate-180 tracking-wide">
            Terminal
          </span>
        </button>

        {runResult && (
          <span
            className={`size-2 rounded-full ${
              runResult.verdict === "Accepted" ? "bg-[#6EE7B7]" : "bg-rose-400"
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

  const iconBtnCls =
    "flex size-7 items-center justify-center rounded-md text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer";

  return (
    <div className="font-fustat flex h-full min-h-0 flex-col overflow-hidden bg-[#06221B] text-white">
      {/* Terminal Header Bar */}
      <div className="flex h-14 shrink-0 items-center justify-between px-3 text-xs font-semibold">
        <div className="flex items-center gap-1 rounded-lg bg-[#041913] p-1 min-w-0">
          {/* Terminal / History Tabs */}
          <button
            type="button"
            onClick={() => setActiveTab("terminal")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === "terminal"
                ? "bg-[#A7E8C9] text-[#06221B]"
                : "text-white/75 hover:text-white"
            )}
          >
            <Terminal className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Terminal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === "history"
                ? "bg-[#A7E8C9] text-[#06221B]"
                : "text-white/75 hover:text-white"
            )}
          >
            <History className="size-3.5 shrink-0" aria-hidden="true" />
            <span>History</span>
            {runHistory.length > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] font-medium",
                  activeTab === "history"
                    ? "bg-[#06221B]/15 text-[#06221B]"
                    : "bg-white/15 text-white/80"
                )}
              >
                {runHistory.length}
              </span>
            )}
          </button>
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
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          {runHistory.length === 0 ? (
            <p className="py-6 text-center font-mono text-xs text-white/55">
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
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0C3128] px-3 py-2 text-left text-xs transition-colors hover:bg-white/10 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          isOk ? "bg-[#6EE7B7]" : "bg-rose-400"
                        )}
                      />
                      <span className="truncate font-semibold text-white">
                        {entry.result.verdict}
                      </span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-white/80">
                        {entry.language}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 font-mono text-[10px] text-white/65">
                      <span>{entry.result.runtimeMs}ms</span>
                      <span>{(entry.result.memoryKb / 1024).toFixed(1)}MB</span>
                      <span className="text-white/50">{entry.timestamp}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div ref={bodyRef} className="flex flex-1 min-h-0 flex-col overflow-hidden px-3 pb-3">
          {/* Output Card */}
          <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#041913]/85">
            {/* Output Card Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[12.5px] font-semibold text-white">
                  Output
                </span>
                {runResult && (
                  <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-normal text-white/55">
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

              {isRunning ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <span className="size-1.5 rounded-full bg-amber-300 animate-pulse" />
                  Running
                </span>
              ) : runResult ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    runResult.verdict === "Accepted"
                      ? "bg-emerald-500/15 text-[#6EE7B7]"
                      : "bg-rose-500/15 text-rose-300"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      runResult.verdict === "Accepted" ? "bg-[#6EE7B7]" : "bg-rose-400"
                    )}
                  />
                  {runResult.verdict}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#6EE7B7]">
                  <span className="size-1.5 rounded-full bg-[#6EE7B7]" />
                  Ready
                </span>
              )}
            </div>

            {/* Output Stream */}
            <div className="flex flex-1 min-h-0 flex-col overflow-y-auto p-4 font-mono text-xs space-y-2.5">
              {isRunning ? (
                <p className="text-[#A7E8C9]">$ running...</p>
              ) : !runResult ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center font-fustat">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-white/8 text-[#A7E8C9]">
                    <Terminal className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="m-0 text-[14px] font-bold text-white">
                      No output yet
                    </p>
                    <p className="m-0 mt-1 text-[12px] text-white/60">
                      Run your code to see the result here.
                    </p>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-[10.5px] text-white/80">
                    <kbd className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5">
                      Ctrl
                    </kbd>
                    <span className="text-white/40">+</span>
                    <kbd className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5">
                      Enter
                    </kbd>
                  </div>
                </div>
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
                    <pre className="whitespace-pre-wrap break-words text-white/95">
                      {runResult.stdout}
                    </pre>
                  ) : (
                    !runResult.stderr &&
                    !runResult.compileOutput && (
                      <p className="text-white/55">
                        (Process exited with no output)
                      </p>
                    )
                  )}
                </>
              )}
            </div>
          </div>

          {/* Horizontal Resizable Splitter between Output and stdin */}
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize input panel"
            onMouseDown={() => setIsDraggingSplit(true)}
            className="flex h-2.5 shrink-0 cursor-row-resize items-center justify-center"
          >
            <div
              className={cn(
                "h-0.5 w-8 rounded-full transition-colors",
                isDraggingSplit ? "bg-[#6EE7B7]" : "bg-white/15 hover:bg-white/30"
              )}
            />
          </div>

          {/* Bottom Stdin Input Card */}
          <div
            style={{ height: `${stdinHeightPercent}%` }}
            className="flex min-h-[112px] shrink-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#041913]/85"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-2.5">
              <span className="text-[12.5px] font-semibold text-white">
                Input (stdin)
              </span>
              {stdin.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onStdinChange("")}
                  className="text-[11.5px] text-white/60 transition-colors hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              ) : (
                <span className="text-[11.5px] text-white/45">Optional</span>
              )}
            </div>
            <div className="flex flex-1 min-h-0 items-start gap-2 px-4 py-3 font-mono text-xs">
              <span className="shrink-0 select-none text-[#6EE7B7]">&gt;</span>
              <textarea
                value={stdin}
                onChange={(e) => onStdinChange(e.target.value)}
                placeholder="Type program input here..."
                spellCheck={false}
                className="flex-1 h-full min-h-0 w-full resize-none bg-transparent font-mono text-xs text-white placeholder:text-white/45 focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
