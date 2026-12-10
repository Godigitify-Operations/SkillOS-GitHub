"use client";

import Image from "next/image";
import { Activity, BookOpen, Code2, FileCheck2, Layers, UserPlus } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";

export interface ActivityItem {
  id: string;
  title: string;
  timeAgo: string;
  icon: "batch" | "student" | "assignment" | "problem" | "lab";
}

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

export function RecentActivityCard({ items = [] }: { items?: ActivityItem[] }) {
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

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => comingSoon("Activity log")}
            className="text-xs font-semibold text-[#3546CA] transition-colors hover:text-[#2A38A8] cursor-pointer"
          >
            View All →
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-[#EEEDF5] bg-[#F9F9FC] px-5 py-8 text-center">
          <div className="mb-2.5 flex size-10 items-center justify-center rounded-full bg-[#EEF2FF] text-[#3546CA]">
            <Activity className="size-4" />
          </div>
          <p className="text-sm font-semibold text-[#111027]">
            No recent activity yet
          </p>
          <p className="mt-1 max-w-xs text-xs text-[#6B7280]">
            Batch, student, and course activity will appear here once the activity feed is connected.
          </p>
        </div>
      ) : (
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
      )}
    </section>
  );
}
