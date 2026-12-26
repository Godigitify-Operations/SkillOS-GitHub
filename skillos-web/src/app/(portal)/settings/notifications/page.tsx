import { Suspense } from "react";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function NotificationsSettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPage portalMode defaultTab="notify" />
    </Suspense>
  );
}
