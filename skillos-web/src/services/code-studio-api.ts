import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

export interface CodeStudioTestCaseInput {
  testCaseId: string;
  input?: string | null;
  expectedOutput: string;
  pointsWeight: number;
  isHidden: boolean;
}

export interface CodeStudioExecuteRequest {
  language: string;
  sourceCode: string;
  testCases: CodeStudioTestCaseInput[];
}

export interface CodeStudioTestCaseResult {
  testCaseId: string;
  passed: boolean;
  verdict: string;
  runtimeMs: number;
  memoryKb: number;
  actualOutput?: string | null;
  errorOutput?: string | null;
  pointsEarned: number;
  isHidden: boolean;
}

export interface CodeStudioExecuteResponse {
  verdict: string;
  passedCount: number;
  totalCount: number;
  score: number;
  maxScore: number;
  maxRuntimeMs: number;
  maxMemoryKb: number;
  results: CodeStudioTestCaseResult[];
}

export function createCodeStudioApi(http: Http) {
  return {
    execute: (payload: CodeStudioExecuteRequest) =>
      http.post<CodeStudioExecuteResponse>(API_PATH.CODE_STUDIO.EXECUTE, payload),
  };
}
