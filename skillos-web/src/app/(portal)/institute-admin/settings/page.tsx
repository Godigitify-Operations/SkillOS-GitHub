import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsPage } from "@/features/settings/components/settings-page";

export const metadata: Metadata = {
  title: "Institute Settings",
  description: "Manage your account, security, and notification preferences.",
};

export default function InstituteSettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPage portalMode defaultTab="profile" />
    </Suspense>
  );
}
