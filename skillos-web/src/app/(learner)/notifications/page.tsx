import type { Metadata } from "next";
import { NotificationsPage } from "@/features/notifications/components/notifications-page";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Stay up to date with your courses, contests, submissions, and Skill Passport activity.",
  robots: { index: false, follow: false },
};

export default function LearnerNotificationsPage() {
  return <NotificationsPage />;
}
