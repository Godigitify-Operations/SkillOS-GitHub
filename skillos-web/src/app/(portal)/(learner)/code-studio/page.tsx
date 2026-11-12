import { redirect } from "next/navigation";
import { STUDENT_CODE_STUDIO_PATH } from "@/lib/routes";

export const dynamic = "force-dynamic";

/**
 * Route file for /code-studio — redirects to role-specific student route (/students/code-studio).
 */
export default function CodeStudioRoute() {
  redirect(STUDENT_CODE_STUDIO_PATH);
}
