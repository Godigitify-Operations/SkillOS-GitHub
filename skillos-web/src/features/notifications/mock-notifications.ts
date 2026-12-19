import {
  COURSES_PATH,
  STUDENT_CONTESTS_PATH,
  STUDENT_SETTINGS_PATH,
  STUDENT_SKILL_PASSPORT_PATH,
  STUDENT_SUBMISSIONS_PATH,
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
} from "@/lib/routes";
import type { NotificationItem } from "./types";

export const INITIAL_NOTIFICATIONS: readonly NotificationItem[] = [
  {
    id: "notif-1",
    category: "contests",
    title: "Weekly DSA Challenge starts in 2 hours",
    description:
      "You are registered for Weekly DSA Challenge #14. Make sure your workspace is ready before 6:00 PM IST.",
    timestamp: "12 min ago",
    group: "Today",
    read: false,
    href: STUDENT_CONTESTS_PATH,
    actionLabel: "View contest",
  },
  {
    id: "notif-2",
    category: "achievements",
    title: "Skill Passport updated with a new badge",
    description:
      "Your verified proficiency in Data Structures & Algorithms moved up after completing 10 problem-solving submissions.",
    timestamp: "1 hour ago",
    group: "Today",
    read: false,
    href: STUDENT_SKILL_PASSPORT_PATH,
    actionLabel: "Open Skill Passport",
  },
  {
    id: "notif-3",
    category: "courses",
    title: "New module unlocked in System Design Fundamentals",
    description:
      "Module 4: Caching Strategies & Distributed Locks is now available. Pick up right where you left off.",
    timestamp: "3 hours ago",
    group: "Today",
    read: false,
    href: COURSES_PATH,
    actionLabel: "Continue course",
  },
  {
    id: "notif-4",
    category: "courses",
    title: "Submission accepted in Code Studio",
    description:
      "Your solution for \"Longest Increasing Subsequence\" passed all 48 test cases with an optimal O(n log n) runtime.",
    timestamp: "Yesterday",
    group: "Earlier this week",
    read: true,
    href: STUDENT_SUBMISSIONS_PATH,
    actionLabel: "View submissions",
  },
  {
    id: "notif-5",
    category: "achievements",
    title: "7-day learning streak achieved",
    description:
      "Consistency pays off! You solved at least one problem every day for the past week.",
    timestamp: "2 days ago",
    group: "Earlier this week",
    read: true,
    href: CODE_STUDIO_PROBLEM_SOLVING_PATH,
    actionLabel: "Keep streak going",
  },
  {
    id: "notif-6",
    category: "system",
    title: "Customize how you receive updates",
    description:
      "Choose which course, contest, and Skill Passport alerts appear in-app or by email.",
    timestamp: "4 days ago",
    group: "Earlier this week",
    read: true,
    href: `${STUDENT_SETTINGS_PATH}?tab=notify`,
    actionLabel: "Manage preferences",
  },
  {
    id: "notif-7",
    category: "contests",
    title: "Results published for Monthly Coding Sprint",
    description:
      "Final leaderboard standings and editorial solutions are now live for review.",
    timestamp: "Last week",
    group: "Older",
    read: true,
    href: STUDENT_CONTESTS_PATH,
    actionLabel: "View results",
  },
] as const;
