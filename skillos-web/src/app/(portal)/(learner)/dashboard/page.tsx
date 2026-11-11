import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Route file for /dashboard — redirects learner to their role-specific dashboard (/students/dashboard).
 */
export default function DashboardRedirect() {
  redirect("/students/dashboard");
}
