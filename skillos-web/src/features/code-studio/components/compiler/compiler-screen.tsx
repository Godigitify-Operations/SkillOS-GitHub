"use client";

import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { CodeStudioRunResponse } from "@/services/code-studio-api";
import {
  COMPILER_LANGUAGES,
  type CompilerLanguage,
} from "@/features/code-studio/data/compiler-templates";
import { CompilerEditorPanel } from "./compiler-editor-panel";
import {
  CompilerOutputPanel,
  type ConsoleViewState,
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
  const [isRunning, setIsRunning] = useState(false);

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
    setIsRunning(true);
    try {
      const res = await api.codeStudio.run({
        language,
        sourceCode: code,
        stdin,
      });
      const data = res.data;
      setRunResult(data);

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
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="-my-4 flex h-[calc(100dvh-80px)] sm:h-[calc(100dvh-88px)] lg:h-[calc(100dvh-100px)] min-h-[500px] w-full flex-col lg:flex-row overflow-hidden rounded-xl border border-studio-panel-border bg-studio-card shadow-xl"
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
          className={`hidden lg:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center border-x border-studio-panel-border transition-colors ${
            isDragging
              ? "bg-ai-accent"
              : "bg-studio-card-header hover:bg-ai-accent/70"
          }`}
        >
          <div className="h-8 w-0.5 rounded-full bg-slate-500/70" />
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
              : "flex h-[42%] lg:h-full lg:w-[var(--console-w)] shrink-0 flex-col min-h-0 overflow-hidden border-t lg:border-t-0 border-studio-panel-border"
        }
      >
        <CompilerOutputPanel
          viewState={consoleView}
          onViewStateChange={setConsoleView}
          stdin={stdin}
          onStdinChange={setStdin}
          runResult={runResult}
          onClearOutput={() => setRunResult(null)}
          isRunning={isRunning}
        />
      </div>
    </div>
  );
}
