"use client";

import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useRunCode } from "@/features/code-studio/data/queries";
import type { CodeStudioRunResponse } from "@/services/code-studio-api";
import {
  COMPILER_LANGUAGES,
  type CompilerLanguage,
} from "@/features/code-studio/data/compiler-templates";
import { CompilerEditorPanel } from "./compiler-editor-panel";
import {
  CompilerOutputPanel,
  type ConsoleViewState,
  type RunHistoryEntry,
} from "./compiler-output-panel";

export function CompilerScreen() {
  const searchParams = useSearchParams();
  const langParam = searchParams.get("lang") as CompilerLanguage | null;
  const initialLanguage: CompilerLanguage =
    langParam && COMPILER_LANGUAGES.some((l) => l.id === langParam)
      ? langParam
      : "python";

  const [consoleView, setConsoleView] = useState<ConsoleViewState>("normal");
  const [consoleWidthPercent, setConsoleWidthPercent] = useState(38);
  const [isDragging, setIsDragging] = useState(false);
  const [stdin, setStdin] = useState("");
  const [runResult, setRunResult] = useState<CodeStudioRunResponse | null>(null);
  const [runHistory, setRunHistory] = useState<RunHistoryEntry[]>([]);
  const [editorTheme, setEditorTheme] = useState<"light" | "dark">("light");
  const runCodeMutation = useRunCode();
  const isRunning = runCodeMutation.isPending;
  const isDark = editorTheme === "dark";

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("skillos-compiler-theme");
      if (saved === "dark" || saved === "light") {
        window.setTimeout(() => setEditorTheme(saved), 0);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleThemeChange = (next: "light" | "dark") => {
    setEditorTheme(next);
    try {
      window.localStorage.setItem("skillos-compiler-theme", next);
    } catch {
      // ignore
    }
  };

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;

      const rightPx = rect.right - e.clientX;
      const nextPercent = (rightPx / rect.width) * 100;
      setConsoleWidthPercent(Math.min(70, Math.max(22, nextPercent)));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging]);

  const handleRunCode = async (code: string, language: CompilerLanguage) => {
    if (isRunning) return;
    if (consoleView === "collapsed") {
      setConsoleView("normal");
    }
    try {
      const data = await runCodeMutation.mutateAsync({
        language,
        sourceCode: code,
        stdin,
      });
      setRunResult(data);
      setRunHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          language,
          result: data,
        },
        ...prev,
      ].slice(0, 10));

      if (data.verdict === "Accepted") {
        toast.success("Execution completed", {
          description: `Finished in ${data.runtimeMs} ms.`,
        });
      } else {
        toast.error(data.verdict, {
          description: data.statusDescription,
        });
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Unable to reach JudgeBox execution service.";
      toast.error("Execution failed", { description: message });
    }
  };

  return (
    <div
      className={`flex h-[calc(100dvh-53px)] sm:h-[calc(100dvh-57px)] min-h-[480px] w-full p-2.5 ${
        isDark ? "bg-[#090814]" : "bg-[#F1F5F9]"
      }`}
    >
      <div
        ref={containerRef}
        className={`flex flex-1 min-h-0 w-full flex-col lg:flex-row overflow-hidden rounded-xl border shadow-xs ${
          isDark
            ? "border-studio-panel-border bg-studio-card"
            : "border-slate-200/90 bg-white"
        }`}
      >
        {/* Left: Code Editor Panel */}
        {consoleView !== "expanded" && (
          <div className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden">
            <CompilerEditorPanel
              onRunCode={handleRunCode}
              isRunning={isRunning}
              initialLanguage={initialLanguage}
              isConsoleCollapsed={consoleView === "collapsed"}
              onExpandConsole={() => setConsoleView("normal")}
              theme={editorTheme}
              onThemeChange={handleThemeChange}
            />
          </div>
        )}

        {/* Draggable Slider / Splitter between Editor and Terminal */}
        {consoleView === "normal" && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize terminal"
            onMouseDown={() => setIsDragging(true)}
            className={`hidden lg:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center border-x transition-colors ${
              isDragging
                ? "border-ai-accent bg-ai-accent"
                : isDark
                  ? "border-studio-panel-border bg-studio-card-header hover:bg-ai-accent/70"
                  : "border-slate-200 bg-slate-100 hover:bg-ai-accent/40"
            }`}
          >
            <div
              className={`h-8 w-0.5 rounded-full ${
                isDark ? "bg-slate-500/70" : "bg-slate-400/70"
              }`}
            />
          </div>
        )}

        {/* Right: Simple Collapsible & Expandable Terminal */}
        <div
          style={
            consoleView === "normal"
              ? { ["--console-w" as string]: `${consoleWidthPercent}%` }
              : undefined
          }
          className={
            consoleView === "collapsed"
              ? "flex flex-col min-h-0 shrink-0 overflow-hidden"
              : consoleView === "expanded"
                ? "flex flex-1 w-full min-h-0 flex-col overflow-hidden"
                : `flex h-[42%] lg:h-full lg:w-[var(--console-w)] shrink-0 flex-col min-h-0 overflow-hidden border-t lg:border-t-0 ${
                    isDark ? "border-studio-panel-border" : "border-slate-200"
                  }`
          }
        >
          <CompilerOutputPanel
            viewState={consoleView}
            onViewStateChange={setConsoleView}
            stdin={stdin}
            onStdinChange={setStdin}
            runResult={runResult}
            runHistory={runHistory}
            onSelectHistory={(entry) => setRunResult(entry.result)}
            onClearHistory={() => setRunHistory([])}
            onClearOutput={() => setRunResult(null)}
            isRunning={isRunning}
            isDark={isDark}
          />
        </div>
      </div>
    </div>
  );
}
