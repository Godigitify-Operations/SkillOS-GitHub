import { redirect } from "next/navigation";
import { STUDENT_COLLABORATE_PATH } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default function StudentWorkspacePage() {
  redirect(STUDENT_COLLABORATE_PATH);
}

