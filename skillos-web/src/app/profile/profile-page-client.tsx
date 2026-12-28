"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PortalShell } from "@/components/layout/portal-shell";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { useSession } from "@/lib/auth/use-session";
import { STUDENT_SETTINGS_PATH } from "@/lib/routes";
import { MenuType } from "@/services/types/enums";

export function ProfilePageClient() {
  const router = useRouter();
  const { canSeeMenu, isBatchScopedInstructor, isSkillOsMentor, isLoading } = useSession();

  const isPortalUser =
    canSeeMenu(MenuType.AdminDashboard) ||
    canSeeMenu(MenuType.InstituteDashboard) ||
    isBatchScopedInstructor ||
    isSkillOsMentor;

  useEffect(() => {
    if (!isLoading && !isPortalUser) {
      router.replace(`${STUDENT_SETTINGS_PATH}?tab=profile`);
    }
  }, [isLoading, isPortalUser, router]);

  if (isLoading || !isPortalUser) {
    return null;
  }

  return (
    <PortalShell>
      <SettingsPage portalMode />
    </PortalShell>
  );
}
