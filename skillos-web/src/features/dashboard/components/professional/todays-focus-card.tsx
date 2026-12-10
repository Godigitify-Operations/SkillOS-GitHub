"use client";

import Image from "next/image";
import { toast } from "sonner";
import { Monitor, FileText, Code2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FocusTask } from "../../types/professional-dashboard";

interface Props {
  tasks: FocusTask[];
}

const TYPE_CONFIG = {
  lesson: {
    bg: "bg-[#EFE3FE]",
    icon: Monitor,
    iconColor: "text-[#8B5CF6]",
  },
  assignment: {
    bg: "bg-[#FFF6E6]",
    icon: FileText,
    iconColor: "text-[#F59E0B]",
  },
  challenge: {
    bg: "bg-[#E4F7EE]",
    icon: Code2,
    iconColor: "text-[#10B981]",
  },
};

const BADGE_VARIANTS: Record<string, string> = {
  orange: "bg-[#FFF0EF] text-[#FF4545]",
  amber: "bg-[#FFF5DF] text-[#CB6E00]",
  blue: "bg-[#EEF2FF] text-[#3749E8]",
  emerald: "bg-[#E4F7EE] text-[#10B981]",
};

/**
 * Today's Focus Card
 * Dynamically maps over tasks with uniform spacing, legible typography, and flush button alignment
 */
export function TodaysFocusCard({ tasks }: Props) {
  return (
    <div className="flex h-full min-h-[240px] flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-white p-5.5 shadow-xs">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative size-9 shrink-0 overflow-hidden rounded-xl">
              <Image
                src="/dashboard/todays-focus-header-icon.svg"
                alt="Today's Focus Icon"
                fill
                priority
                className="object-contain"
              />
            </div>

            <div>
              <h2 className="text-base font-semibold text-[#0D1538]">
                Today&apos;s Focus
              </h2>
              <p className="text-xs text-[#5E6789]">
                Your priority actions to stay on track.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toast.info("Today's Focus tasks coming soon")}
            className="whitespace-nowrap shrink-0 text-base font-semibold text-[#3749E8] transition-colors hover:underline cursor-pointer"
          >
            View All →
          </button>
        </div>

        {/* Divider */}
        <div className="mt-3.5 mb-2 h-px w-full bg-[#DEE3FA]" />
      </div>

      {/* Dynamic Tasks List */}
      <div className="flex flex-1 flex-col justify-between pt-2.5 pb-1 gap-2.5 sm:gap-3">
        {tasks && tasks.length > 0 ? (
          tasks.slice(0, 3).map((task) => {
            const config = TYPE_CONFIG[task.type] || TYPE_CONFIG.challenge;
            const Icon = config.icon;
            const isPrimary = task.progressPercent !== undefined;

            return (
              <div key={task.id} className="flex items-center justify-between gap-3">
                {/* Left: Icon + Text */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg",
                      config.bg
                    )}
                  >
                    <Icon className={cn("size-4", config.iconColor)} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[#0D1538]">
                      {task.title}
                    </h3>
                    <div className="flex items-center gap-2 min-w-0">
                      <p className="truncate text-xs text-[#5E6789]">
                        {task.subtitle}
                      </p>
                      {task.badge && (
                        <span
                          className={cn(
                            "sm:hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            BADGE_VARIANTS[task.badge.variant] || BADGE_VARIANTS.orange
                          )}
                        >
                          {task.badge.label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Center-Right Indicator: Progress Bar or Badge */}
                {task.progressPercent !== undefined ? (
                  <div className="hidden sm:flex items-center justify-end w-32 shrink-0 gap-2">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-[#F0F2FF]">
                      <div
                        className="h-full rounded-full bg-[#50CD84]"
                        style={{ width: `${task.progressPercent}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#0D1538]">
                      {task.progressPercent}%
                    </span>
                  </div>
                ) : task.badge ? (
                  <div className="hidden sm:flex items-center justify-end w-32 shrink-0">
                    <span
                      className={cn(
                        "rounded-full px-3 py-0.5 text-xs font-semibold",
                        BADGE_VARIANTS[task.badge.variant] || BADGE_VARIANTS.orange
                      )}
                    >
                      {task.badge.label}
                    </span>
                  </div>
                ) : (
                  <div className="hidden sm:flex w-32 shrink-0" />
                )}

                {/* Right Button */}
                <button
                  type="button"
                  onClick={() => toast.info(`${task.title} coming soon`, { description: "It's on the way." })}
                  className={cn(
                    "flex h-[30px] w-[88px] sm:w-[126px] shrink-0 items-center justify-center rounded-md text-xs font-semibold transition-all cursor-pointer",
                    isPrimary
                      ? "bg-[#3749E8] text-white shadow-2xs hover:bg-[#2e3ec4]"
                      : "border border-[#DEE3FA] bg-white text-[#3749E8] hover:bg-slate-50"
                  )}
                >
                  {task.ctaLabel}
                </button>
              </div>
            );
          })
        ) : (
          <div className="flex flex-1 items-center justify-center text-xs text-[#5E6789]">
            No priority tasks today.
          </div>
        )}
      </div>
    </div>
  );
}
