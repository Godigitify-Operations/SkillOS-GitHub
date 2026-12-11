export type ProblemDifficulty = "Easy" | "Medium" | "Hard";

export interface ProblemExample {
  id: number;
  input: string;
  output: string;
  explanation?: string;
}

export interface ProblemConstraint {
  id: number;
  text: string;
}

export interface ProblemDetail {
  id: string;
  number: number;
  title: string;
  difficulty: ProblemDifficulty;
  tags: string[];
  description: string[];
  examples: ProblemExample[];
  constraints: string[];
  likesCount: number;
  dislikesCount: number;
  commentsCount: number;
}

export interface TestCaseItem {
  id: number;
  label: string;
  name: string;
  input: {
    nums: number[];
    target: number;
  };
  expectedOutput: number[];
  actualOutput?: number[];
  passed?: boolean;
}

export interface ExecutionResult {
  status:
    | "Accepted"
    | "Wrong Answer"
    | "Time Limit Exceeded"
    | "Runtime Error"
    | "Compilation Error"
    | "Internal Error";
  runtimeMs: number;
  runtimeBeatsPercent: number;
  memoryMb: number;
  memoryBeatsPercent: number;
  totalTestCases: number;
  passedTestCases: number;
  consoleOutput?: string;
}

export type SupportedLanguage = "python" | "javascript" | "typescript" | "cpp" | "java";

export interface AIChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  timestamp: string;
}

