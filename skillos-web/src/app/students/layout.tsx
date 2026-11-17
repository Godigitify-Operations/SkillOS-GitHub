"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth/use-session";
import { MenuType } from "@/services/types/enums";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";

export default function StudentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { canSeeMenu, isLoading } = useSession();

  const isInstituteAdmin =
    canSeeMenu(MenuType.InstituteCourses) ||
    canSeeMenu(MenuType.InstituteDashboard);

  useEffect(() => {
    if (!isLoading && isInstituteAdmin) {
      router.replace(INSTITUTE_COURSES_PATH);
    }
  }, [isLoading, isInstituteAdmin, router]);

  if (isLoading || isInstituteAdmin) {
    return null;
  }

  return <>{children}</>;
}
