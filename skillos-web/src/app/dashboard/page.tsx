import type { Metadata } from "next";
import { DashboardDispatcherClient } from "./dashboard-dispatcher-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Dashboard",
  description: "SkillOS Learning Operating System - Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <DashboardDispatcherClient />;
}
