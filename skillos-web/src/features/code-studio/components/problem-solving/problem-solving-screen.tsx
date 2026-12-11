"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/api/client";
import { ProblemDescriptionPanel } from "./problem-description-panel";
import { CodeEditorPanel } from "./code-editor-panel";
import { TestCasesPanel } from "./test-cases-panel";
import { AIAssistantDrawer } from "./ai-assistant-drawer";
import {
  MOCK_PROBLEM_TWO_SUM,
  MOCK_TEST_CASES,
} from "@/features/code-studio/data/mock-problem-solving";
import { wrapTwoSumForJudgeBox } from "@/features/code-studio/utils/two-sum-runner";
import type {
  TestCaseItem,
  ExecutionResult,
  SupportedLanguage,
} from "@/features/code-studio/types/problem-solving";

function parseOutputArray(raw?: string | null): number[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw.trim());
    if (Array.isArray(parsed) && parsed.every((n) => typeof n === "number")) {
      return parsed;
    }
  } catch {
    // ignore unparseable stdout
  }
  return undefined;
}

function normalizeVerdict(verdict: string): ExecutionResult["status"] {
  switch (verdict) {
    case "Accepted":
    case "Wrong Answer":
    case "Time Limit Exceeded":
    case "Runtime Error":
    case "Compilation Error":
    case "Internal Error":
      return verdict;
    default:
      return "Runtime Error";
  }
}

export function ProblemSolvingScreen() {
  const searchParams = useSearchParams();
  const projectParam = searchParams.get("project");
  const projectNameParam = searchParams.get("name") || searchParams.get("repo");
  const langParam = searchParams.get("lang") as SupportedLanguage | null;
  const aiParam = searchParams.get("ai");

  const [testCases, setTestCases] = useState<TestCaseItem[]>(() =>
    MOCK_TEST_CASES.map(({ actualOutput: _a, passed: _p, ...tc }) => tc),
  );
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(aiParam === "true");

  useEffect(() => {
    if (projectNameParam || projectParam) {
      const name = projectNameParam || projectParam;
      toast.info(`Workspace: ${name}`, {
        description: `Selected ${langParam ? langParam.toUpperCase() : "Python"} runtime.`,
      });
    }
  }, [projectNameParam, projectParam, langParam]);

  const executeCases = async (
    code: string,
    language: SupportedLanguage,
    mode: "run" | "submit",
  ) => {
    if (isRunning) return;
    setIsRunning(true);
    try {
      const wrappedSource = wrapTwoSumForJudgeBox(code, language);
      const casesToRun = mode === "run" ? testCases.slice(0, 2) : testCases;
      const res = await api.codeStudio.execute({
        language,
        sourceCode: wrappedSource,
        testCases: casesToRun.map((tc) => ({
          testCaseId: String(tc.id),
          input: JSON.stringify(tc.input),
          expectedOutput: JSON.stringify(tc.expectedOutput),
          pointsWeight: 25,
          isHidden: false,
        })),
      });

      const data = res.data;
      const resultMap = new Map(data.results.map((r) => [r.testCaseId, r]));

      setTestCases((prev) =>
        prev.map((tc) => {
          const matched = resultMap.get(String(tc.id));
          if (!matched) return tc;
          return {
            ...tc,
            passed: matched.passed,
            actualOutput: parseOutputArray(matched.actualOutput),
          };
        }),
      );

      const firstError = data.results.find((r) => r.errorOutput)?.errorOutput;
      const consoleLines = [
        `> ${language} (${mode})`,
        `Verdict: ${data.verdict} (${data.passedCount}/${data.totalCount} passed)`,
        `Max Time: ${data.maxRuntimeMs} ms | Max Memory: ${(data.maxMemoryKb / 1024).toFixed(1)} MB`,
        ...(firstError ? ["", firstError] : []),
      ];

      setResult({
        status: normalizeVerdict(data.verdict),
        runtimeMs: data.maxRuntimeMs,
        runtimeBeatsPercent: 0,
        memoryMb: Number((data.maxMemoryKb / 1024).toFixed(1)),
        memoryBeatsPercent: 0,
        totalTestCases: data.totalCount,
        passedTestCases: data.passedCount,
        consoleOutput: consoleLines.join("\n"),
      });

      if (data.verdict === "Accepted") {
        toast.success(`${mode === "submit" ? "Submitted" : "Run"}: Accepted`, {
          description: `${data.passedCount}/${data.totalCount} test cases passed in ${data.maxRuntimeMs} ms.`,
        });
      } else {
        toast.error(`${mode === "submit" ? "Submitted" : "Run"}: ${data.verdict}`, {
          description: `${data.passedCount}/${data.totalCount} test cases passed.`,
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
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      {/* Main Split IDE View (Problem Panel on Left, Editor + Results on Right) */}
      <div className="grid h-full min-h-0 flex-1 grid-cols-1 gap-3.5 overflow-hidden lg:grid-cols-12 lg:gap-4">
        {/* Left Column: Problem Description (5/12) - Pinned Card with internal scroll & Prev/Next */}
        <div className="flex h-full min-h-0 flex-col overflow-hidden lg:col-span-5">
          <ProblemDescriptionPanel problem={MOCK_PROBLEM_TWO_SUM} />
        </div>

        {/* Right Column: Code Editor & Test Cases (7/12) - Balanced Proportional Split */}
        <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden lg:col-span-7">
          {/* Top: Code Editor Panel (56% height, scrolls internally) */}
          <div className="flex-[56] min-h-[280px] flex flex-col min-h-0 overflow-hidden">
            <CodeEditorPanel
              onRunCode={(code, lang) => void executeCases(code, lang, "run")}
              onSubmitCode={(code, lang) => void executeCases(code, lang, "submit")}
              isRunning={isRunning}
              onToggleAIAssistant={() => setIsAIOpen((prev) => !prev)}
              isAIAssistantOpen={isAIOpen}
              initialLanguage={langParam || "python"}
              projectName={projectNameParam || (projectParam ? `Project: ${projectParam}` : undefined)}
            />
          </div>

          {/* Bottom: Test Cases & Execution Results Panel (44% height) */}
          <div className="flex-[44] min-h-[260px] flex flex-col min-h-0 overflow-hidden">
            <TestCasesPanel
              testCases={testCases}
              result={result}
              isRunning={isRunning}
            />
          </div>
        </div>
      </div>

      {/* AI Assistant Drawer (Opens from Editor Toolbar, doesn't block Console) */}
      <AIAssistantDrawer
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
      />
    </div>
  );
}
