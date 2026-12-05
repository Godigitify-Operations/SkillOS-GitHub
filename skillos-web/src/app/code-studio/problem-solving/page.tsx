import type { Metadata } from "next";
import { StudentProblemSolvingClient } from "@/features/code-studio/components/problem-solving/student-problem-solving-client";

export const metadata: Metadata = {
  title: "Problem Solving",
  description: "Interactive online problem solving and code editor screen with test cases and AI Assistant.",
  robots: { index: false, follow: false },
};

export default function ProblemSolvingPage() {
  return <StudentProblemSolvingClient />;
}

