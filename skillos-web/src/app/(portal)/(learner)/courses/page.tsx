import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Portal Learner Courses Page:
 * Redirects to the dedicated Student Courses route (/students/courses).
 */
export default function Page() {
  redirect("/students/courses");
}
