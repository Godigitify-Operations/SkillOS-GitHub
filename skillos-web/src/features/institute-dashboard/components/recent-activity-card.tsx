"use client";

import Image from "next/image";
import Link from "next/link";
import { BookOpen, Code2, FileCheck2, Layers, UserPlus } from "lucide-react";
import { INSTITUTE_CONTESTS_PATH } from "@/lib/routes";

interface ActivityItem {
  id: string;
  title: string;
  timeAgo: string;
  icon: "batch" | "student" | "assignment" | "problem" | "lab";
}

const DEFAULT_ACTIVITIES: ActivityItem[] = [
  {
    id: "act-1",
    title: "New batch “B.Tech CSE – 2026 (A)” created",
    timeAgo: "10 mins ago",
    icon: "batch",
  },
  {
    id: "act-2",
    title: "5 students added to the batch",
    timeAgo: "25 mins ago",
    icon: "student",
  },
  {
    id: "act-3",
    title: "Assignment “DBMS – Lab 1” published",
    timeAgo: "1 hr ago",
    icon: "assignment",
  },
  {
    id: "act-4",
    title: "New problem added to DSA (Arrays)",
    timeAgo: "2 hrs ago",
    icon: "problem",
  },
  {
    id: "act-5",
    title: "Lab “Web Dev – HTML Basics” updated",
    timeAgo: "3 hrs ago",
    icon: "lab",
  },
];

const ICON_CONFIG: Record<
  ActivityItem["icon"],
  { bg: string; fg: string; Icon: typeof Layers }
> = {
  batch: { bg: "bg-[#E9F3FF]", fg: "text-[#2563EB]", Icon: Layers },
  student: { bg: "bg-[#F1EDFF]", fg: "text-[#6D28D9]", Icon: UserPlus },
  assignment: { bg: "bg-[#FFEAF0]", fg: "text-[#E11D48]", Icon: FileCheck2 },
  problem: { bg: "bg-[#E7F8EC]", fg: "text-[#15803D]", Icon: Code2 },
  lab: { bg: "bg-[#FFF4E5]", fg: "text-[#EA7A0C]", Icon: BookOpen },
};

export function RecentActivityCard({ items = DEFAULT_ACTIVITIES }: { items?: ActivityItem[] }) {
  return (
    <section className="flex flex-1 flex-col rounded-2xl border border-[#EEEDF5] bg-white p-4 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
      <div className="flex items-center justify-between gap-2 mt-2">
        <div className="flex items-center gap-2">
          <Image
            src="/icons/institute-dashboard/recent-activity.svg"
            alt=""
            width={24}
            height={24}
            className="size-6 shrink-0"
          />
          <h3 className="text-[17px] font-bold tracking-[-0.01em] text-[#111027]">
            Recent Activity
          </h3>
        </div>

        <Link
          href={INSTITUTE_CONTESTS_PATH}
          className="text-xs font-semibold text-[#3546CA] transition-colors hover:text-[#2A38A8]"
        >
          View All →
        </Link>
      </div>

      <ul className="mt-7 flex flex-col divide-y divide-[#EEEDF5]">
        {items.map((item) => {
          const { bg, fg, Icon } = ICON_CONFIG[item.icon];
          return (
            <li key={item.id} className="flex items-center justify-between gap-2.5 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${bg} ${fg}`}>
                  <Icon className="size-4" />
                </span>
                <p className="line-clamp-2 text-[13px] leading-snug font-medium text-[#111027]">
                  {item.title}
                </p>
              </div>
              <span className="shrink-0 text-[11px] text-[#4B4A63]">{item.timeAgo}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
