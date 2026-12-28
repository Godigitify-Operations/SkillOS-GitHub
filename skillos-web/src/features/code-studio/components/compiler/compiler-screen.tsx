"use client";

import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { safeSessionStorage } from "@/lib/safe-storage";
import { cn } from "@/lib/utils";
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
    const saved = safeSessionStorage.getItem("skillos-compiler-theme");
    if (saved !== "dark" && saved !== "light") return;
    const timer = window.setTimeout(() => setEditorTheme(saved), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleThemeChange = (next: "light" | "dark") => {
    setEditorTheme(next);
    safeSessionStorage.setItem("skillos-compiler-theme", next);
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
      className={`font-fustat flex flex-1 min-h-0 w-full overflow-hidden ${
        isDark ? "bg-[#090814]" : "bg-white"
      }`}
    >
      <div
        ref={containerRef}
        className="flex flex-1 min-h-0 w-full flex-col lg:flex-row overflow-hidden"
      >
        {/* Left: Code Editor Panel */}
        {consoleView !== "expanded" && (
          <div
            className={`flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden ${
              isDark ? "bg-studio-card" : "bg-white"
            }`}
          >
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

        {/* Draggable Dotted Resize Splitter between Editor and Terminal */}
        {consoleView === "normal" && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize terminal"
            title="Drag to resize"
            onMouseDown={() => setIsDragging(true)}
            className={cn(
              "hidden lg:flex w-2 shrink-0 cursor-col-resize flex-col items-center justify-center gap-1 border-x transition-colors",
              isDragging
                ? "border-[#0F7A5F] bg-[#E6F4EF]"
                : "border-slate-200/80 bg-[#F4F8F6] hover:bg-[#E6F4EF]",
            )}
          >
            {[0, 1, 2, 3, 4].map((dot) => (
              <span
                key={dot}
                aria-hidden="true"
                className={cn(
                  "size-[3px] rounded-full transition-colors",
                  isDragging ? "bg-[#0F7A5F]" : "bg-[#7B9188]/70",
                )}
              />
            ))}
          </div>
        )}

        {/* Right: Dark Emerald Terminal Card */}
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
                : "flex h-[42%] lg:h-full lg:w-[var(--console-w)] shrink-0 flex-col min-h-0 overflow-hidden"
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
