import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Route file for /code-studio — redirects to role-specific student route (/students/code-studio).
 */
export default function CodeStudioRoute() {
  redirect("/students/code-studio");
}
