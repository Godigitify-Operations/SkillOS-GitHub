import { redirect } from "next/navigation";
import { STUDENT_PROBLEM_SOLVING_PATH } from "@/lib/routes";

export default function CodeStudioProblemSolvingAliasPage() {
  redirect(STUDENT_PROBLEM_SOLVING_PATH);
}

