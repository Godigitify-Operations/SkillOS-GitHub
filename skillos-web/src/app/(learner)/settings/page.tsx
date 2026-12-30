import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsPage, SettingsPageSkeleton } from "@/features/settings/components/settings-page";

export const metadata: Metadata = {
  title: "Settings",
  description: "Your profile, sign-in, learning profile, notifications and Skill Passport privacy.",
  robots: { index: false, follow: false },
};

export default function StudentSettingsPage() {
  return (
    <Suspense fallback={<SettingsPageSkeleton />}>
      <SettingsPage />
    </Suspense>
  );
}
