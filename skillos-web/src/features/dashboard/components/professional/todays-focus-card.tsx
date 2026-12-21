"use client";

import Image from "next/image";
import Link from "next/link";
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
    <div className="flex h-full flex-col rounded-2xl border border-[#DEE3FA] bg-white p-5 shadow-xs transition-shadow hover:shadow-[0_6px_22px_-14px_rgba(15,23,42,0.14)]">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="relative size-8 shrink-0 overflow-hidden rounded-lg">
              <Image
                src="/dashboard/todays-focus-header-icon.svg"
                alt="Today's Focus Icon"
                fill
                priority
                className="object-contain"
              />
            </div>

            <div>
              <h2 className="text-[14px] font-semibold leading-tight text-[#0D1538]">
                Today&apos;s Focus
              </h2>
              <p className="text-[11px] text-[#5E6789]">
                Your priority actions to stay on track.
              </p>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="mt-3 mb-3.5 h-px w-full bg-[#DEE3FA]" />
      </div>

      {/* Dynamic Tasks List */}
      <div className="flex flex-1 flex-col justify-start gap-2.5">
        {tasks && tasks.length > 0 ? (
          tasks.slice(0, 3).map((task) => {
            const config = TYPE_CONFIG[task.type] || TYPE_CONFIG.challenge;
            const Icon = config.icon;
            const isPrimary = task.progressPercent !== undefined;

            return (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EDFA] bg-[#F7F9FF] px-3.5 py-2.5 transition-colors hover:border-[#C7D2FE] hover:bg-[#F2F5FF]"
              >
                {/* Left: Icon + Text */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-md",
                      config.bg
                    )}
                  >
                    <Icon className={cn("size-3.5", config.iconColor)} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-[13px] font-semibold leading-snug text-[#0D1538]">
                      {task.title}
                    </h3>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="truncate text-[11px] text-[#5E6789]">
                        {task.subtitle}
                      </p>
                      {task.badge && (
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold leading-none",
                            BADGE_VARIANTS[task.badge.variant] || BADGE_VARIANTS.orange
                          )}
                        >
                          {task.badge.label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Button */}
                <Link
                  href={task.ctaHref}
                  className={cn(
                    "flex h-[28px] shrink-0 items-center justify-center rounded-md px-3 text-[11.5px] font-semibold transition-all whitespace-nowrap cursor-pointer",
                    isPrimary
                      ? "bg-[#3546CA] text-white shadow-2xs hover:bg-[#2a39b0]"
                      : "border border-[#D5DCFA] bg-white text-[#3546CA] hover:border-[#3546CA] hover:bg-[#3546CA] hover:text-white"
                  )}
                >
                  {task.ctaLabel}
                </Link>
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
