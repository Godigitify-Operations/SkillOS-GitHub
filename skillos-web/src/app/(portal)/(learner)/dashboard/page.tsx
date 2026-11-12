import { redirect } from "next/navigation";
import { STUDENT_DASHBOARD_PATH } from "@/lib/routes";

export const dynamic = "force-dynamic";

/**
 * Route file for /dashboard — redirects learner to their role-specific dashboard (/students/dashboard).
 */
export default function DashboardRedirect() {
  redirect(STUDENT_DASHBOARD_PATH);
}
