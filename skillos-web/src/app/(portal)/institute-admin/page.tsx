import { redirect } from "next/navigation";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";

export default function InstituteAdminDashboardPage() {
  redirect(INSTITUTE_COURSES_PATH);
}
