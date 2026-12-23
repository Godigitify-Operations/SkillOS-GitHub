import { Suspense } from "react";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function PrivacySecuritySettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPage portalMode defaultTab="security" />
    </Suspense>
  );
}
