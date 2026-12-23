export type NotificationCategory = "courses" | "contests" | "achievements" | "system";

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  description: string;
  timestamp: string;
  group: "Today" | "Earlier this week" | "Older";
  read: boolean;
  href?: string;
  actionLabel?: string;
}
