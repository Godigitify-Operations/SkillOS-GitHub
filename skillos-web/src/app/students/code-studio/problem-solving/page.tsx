import type { Metadata } from "next";
import { StudentProblemSolvingClient } from "@/features/code-studio/components/problem-solving/student-problem-solving-client";

export const metadata: Metadata = {
  title: "Problem Solving Code Screen | Code Studio | Techlearns",
  description: "Interactive online problem solving and code editor screen with test cases and AI Assistant.",
};

export default function ProblemSolvingPage() {
  return <StudentProblemSolvingClient />;
}

