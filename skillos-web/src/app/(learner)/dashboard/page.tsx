import type { Metadata } from "next";
import { DashboardDispatcherClient } from "./dashboard-dispatcher-client";


export const metadata: Metadata = {
  title: "Dashboard",
  description: "SkillOS Learning Operating System - Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <DashboardDispatcherClient />;
}
