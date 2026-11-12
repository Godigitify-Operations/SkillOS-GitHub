import { redirect } from "next/navigation";
import { STUDENT_COURSES_PATH } from "@/lib/routes";

export const dynamic = "force-dynamic";

/**
 * Portal Learner Courses Page:
 * Redirects to the dedicated Student Courses route (/students/courses).
 */
export default function Page() {
  redirect(STUDENT_COURSES_PATH);
}
