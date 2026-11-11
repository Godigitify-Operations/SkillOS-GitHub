import type { Metadata } from "next";
import { DashboardPage } from "@/features/dashboard/components/dashboard-page";

/**
 * Route file for /dashboard — where sign-in lands.
 */
export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DashboardPage />;
}

