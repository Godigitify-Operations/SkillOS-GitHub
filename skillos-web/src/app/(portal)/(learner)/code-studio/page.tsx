import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Portal Learner Code Studio Route:
 * Redirects to the dedicated Student Code Studio route (/students/code-studio).
 */
export default function Page() {
  redirect("/students/code-studio");
}
