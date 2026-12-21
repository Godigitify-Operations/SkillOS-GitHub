import { Suspense } from "react";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function AccountSettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPage portalMode defaultTab="profile" />
    </Suspense>
  );
}
