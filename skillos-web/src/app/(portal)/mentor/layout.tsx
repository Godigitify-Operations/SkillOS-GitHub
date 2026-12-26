"use client";

import { usePathname } from "next/navigation";
import { AccessGate } from "@/components/shared/access-gate";
import { useSession } from "@/lib/auth/use-session";
import { MENTOR_COURSES_PATH, MENTOR_SUBMISSIONS_PATH } from "@/lib/routes";
import { MenuType } from "@/services/types/enums";

export default function MentorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isSkillOsMentor, isLoading } = useSession();

  if (isLoading) return null;

  if (isSkillOsMentor) {
    const isAllowed =
      pathname === MENTOR_COURSES_PATH ||
      pathname.startsWith(`${MENTOR_COURSES_PATH}/`) ||
      pathname === MENTOR_SUBMISSIONS_PATH ||
      pathname.startsWith(`${MENTOR_SUBMISSIONS_PATH}/`);

    if (!isAllowed) {
      return <p role="alert" className="p-6">You do not have access to this page.</p>;
    }
  }

  return <AccessGate menu={MenuType.InstituteCourses}>{children}</AccessGate>;
}
