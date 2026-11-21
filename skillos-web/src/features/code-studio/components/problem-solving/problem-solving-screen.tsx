"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ProblemDescriptionPanel } from "./problem-description-panel";
import { CodeEditorPanel } from "./code-editor-panel";
import { TestCasesPanel } from "./test-cases-panel";
import { AIAssistantDrawer } from "./ai-assistant-drawer";
import {
  MOCK_PROBLEM_TWO_SUM,
  MOCK_TEST_CASES,
  MOCK_EXECUTION_RESULT,
} from "@/features/code-studio/data/mock-problem-solving";
import type {
  TestCaseItem,
  ExecutionResult,
  SupportedLanguage,
} from "@/features/code-studio/types/problem-solving";

/**
 * Problem Solving Code Screen matching Figma Frame #452:1752:
 * - Clean Split View:
 *     - Left: Problem Description Panel with embedded Prev/Next problem controls (#452:1923)
 *     - Right: Code Editor (#452:2023) + Test Cases & Results Panel (#452:2106)
 * - AI Assistant Floating Tab & Drawer (#452:2158 / #452:2165)
 */
export function ProblemSolvingScreen() {
  const searchParams = useSearchParams();
  const projectParam = searchParams.get("project");
  const projectNameParam = searchParams.get("name") || searchParams.get("repo");
  const langParam = searchParams.get("lang") as SupportedLanguage | null;
  const aiParam = searchParams.get("ai");

  const [testCases, setTestCases] = useState<TestCaseItem[]>(MOCK_TEST_CASES);
  const [result, setResult] = useState<ExecutionResult | null>(MOCK_EXECUTION_RESULT);
  const [isRunning, setIsRunning] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(aiParam === "true");

  useEffect(() => {
    if (aiParam === "true") {
      setIsAIOpen(true);
    }
  }, [aiParam]);

  useEffect(() => {
    if (projectNameParam || projectParam) {
      const name = projectNameParam || projectParam;
      toast.success(`Workspace: ${name}`, {
        description: `Active sandbox loaded with ${langParam ? langParam.toUpperCase() : "Python"} runtime.`,
      });
    }
  }, [projectNameParam, projectParam, langParam]);

  const handleRunCode = () => {
    setIsRunning(true);

    setTimeout(() => {
      const runtime = Math.floor(Math.random() * 20) + 45;
      // Simulate running against all 4 test cases
      setTestCases((prev) =>
        prev.map((tc) => ({
          ...tc,
          passed: true,
          actualOutput: tc.expectedOutput,
        })),
      );
      setResult({
        status: "Accepted",
        runtimeMs: runtime,
        runtimeBeatsPercent: 92,
        memoryMb: 16.4,
        memoryBeatsPercent: 88,
        totalTestCases: 4,
        passedTestCases: 4,
      });
      setIsRunning(false);
      toast.success("All 4 test cases passed!", {
        description: `Runtime: ${runtime}ms • Beats 92% of submissions`,
      });
    }, 600);
  };

  const handleSubmitCode = (code: string) => {
    void code;
    setIsRunning(true);

    setTimeout(() => {
      setTestCases((prev) =>
        prev.map((tc) => ({
          ...tc,
          passed: true,
          actualOutput: tc.expectedOutput,
        })),
      );
      setResult({
        status: "Accepted",
        runtimeMs: 46,
        runtimeBeatsPercent: 95,
        memoryMb: 16.2,
        memoryBeatsPercent: 90,
        totalTestCases: 4,
        passedTestCases: 4,
      });
      setIsRunning(false);
      toast.success("Solution Accepted!", {
        description: "Runtime: 46ms (Beats 95%) • Memory: 16.2MB (Beats 90%)",
      });
    }, 700);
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
              onRunCode={handleRunCode}
              onSubmitCode={handleSubmitCode}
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
