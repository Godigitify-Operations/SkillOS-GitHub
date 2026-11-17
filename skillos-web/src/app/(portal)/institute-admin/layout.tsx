"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth/use-session";
import { MenuType } from "@/services/types/enums";
import { STUDENT_DASHBOARD_PATH } from "@/lib/routes";

export default function InstituteAdminLayout({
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
    if (!isLoading && !isInstituteAdmin) {
      router.replace(STUDENT_DASHBOARD_PATH);
    }
  }, [isLoading, isInstituteAdmin, router]);

  if (isLoading || !isInstituteAdmin) {
    return null;
  }

  return <>{children}</>;
}
