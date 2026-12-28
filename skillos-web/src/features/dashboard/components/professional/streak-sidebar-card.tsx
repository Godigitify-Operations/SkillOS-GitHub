"use client";

import { useMemo } from "react";
import Link from "next/link";
import { COMPILER_PATH } from "@/lib/routes";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import type { StreakInfo } from "../../types/professional-dashboard";

interface StreakSidebarCardProps {
  streak: StreakInfo;
}

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"] as const;
const MILESTONES = [5, 10, 15, 30, 50, 100, 365] as const;
const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five"] as const;

function getLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getNextMilestone(days: number): number {
  for (const m of MILESTONES) {
    if (days < m) return m;
  }
  return Math.ceil((days + 1) / 100) * 100;
}

function StackedFlameIllustration() {
  return (
    <div className="relative flex size-[120px] items-center justify-center">
      {/* Warm ambient fire glow above the logs */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full bg-gradient-to-t from-[#FF5D38]/55 via-[#FF9F1C]/40 to-[#FFD45C]/25 blur-2xl"
      />
      <svg
        width="116"
        height="112"
        viewBox="0 0 116 112"
        fill="none"
        aria-hidden="true"
        className="relative z-10 select-none drop-shadow-[0_10px_22px_rgba(255,107,53,0.45)]"
      >
        <defs>
          <linearGradient id="campfireOuter" x1="58" y1="74" x2="58" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5D38" />
            <stop offset="55%" stopColor="#FF8C24" />
            <stop offset="100%" stopColor="#FFD45C" />
          </linearGradient>
          <linearGradient id="campfireInner" x1="58" y1="70" x2="58" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFB703" />
            <stop offset="100%" stopColor="#FFF3B0" />
          </linearGradient>
        </defs>

        {/* Crossed campfire logs */}
        <g>
          {/* Back-left log piece */}
          <path
            d="M24 72L48 77L23 81C21 78.5 21.5 74.5 24 72Z"
            fill="#8D382B"
            stroke="#6B251D"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Back-right log piece */}
          <path
            d="M90 95L62 88L84 80L93 87C94 90 92.5 93.5 90 95Z"
            fill="#9E4232"
            stroke="#6B251D"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Small wood notch / highlight on right end */}
          <path
            d="M92 86L88.5 89L92.5 91"
            stroke="#6B251D"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Main front diagonal log with little side twigs */}
          <path
            d="M20 90L40 83L37 94L42 93L47 81L54 84L53 79L69 73L69 65L73 66L74 71L82 68C85.5 71 86.5 76.5 84 80L25 99C21 97.5 18.5 94 20 90Z"
            fill="#A64834"
            stroke="#6B251D"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Subtle wood highlight stripe */}
          <path
            d="M25 92.5L78 73.5"
            stroke="#C26247"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>

        {/* Lit double-peak rounded diamond flame above the logs */}
        <path
          d="M54 73L34 50C31.5 47 31.5 42.8 33.8 39.5L41.5 28.5C43.5 25.8 47.2 26.2 48.8 29.2L50.5 32.5L57.5 15.5C59.2 11.5 64.8 11.5 66.5 15.5L80 41.5C82 45.2 81.2 49.8 78 52.8L59.5 73C58 74.6 55.5 74.6 54 73Z"
          fill="url(#campfireOuter)"
          stroke="#FF9F1C"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Inner glowing flame diamond */}
        <path
          d="M56.5 68L43.5 52.5C42 50.8 42.2 48.2 43.8 46.5L55 32.5C56.8 30.2 60.4 30.5 61.8 33.2L69.5 48C70.8 50.4 70.2 53.4 68.2 55.2L58.5 68C58 68.6 57 68.6 56.5 68Z"
          fill="url(#campfireInner)"
        />

        {/* White-hot core spark */}
        <path
          d="M57 63L50 53.5L57.5 43L64 53.5L57 63Z"
          fill="#FFFBEA"
        />

        {/* Rising ember sparks */}
        <circle cx="40" cy="18" r="2" fill="#FFD45C" opacity="0.9" />
        <circle cx="78" cy="22" r="1.8" fill="#FF832B" opacity="0.85" />
        <circle cx="52" cy="8" r="1.4" fill="#FFE899" opacity="0.85" />
      </svg>
    </div>
  );
}

function DayFlameBadge({ active, isToday }: { active: boolean; isToday: boolean }) {
  return (
    <svg
      width="34"
      height="36"
      viewBox="0 0 34 36"
      fill="none"
      aria-hidden="true"
      className={cn(
        "absolute inset-0 m-auto",
        active && isToday && "drop-shadow-[0_0_8px_rgba(255,159,28,0.65)]",
      )}
    >
      <path
        d="M15.5 34L3.5 21.5C2 20 2 17.6 3.4 15.8L8.2 9.8C9.4 8.3 11.5 8.5 12.4 10.2L13.5 12.2L18 3.2C19 1.2 22 1.2 23 3.2L30.5 16.8C31.7 19 31.2 21.6 29.4 23.4L18.5 34C17.7 34.8 16.3 34.8 15.5 34Z"
        fill={active ? "url(#dayFlameFill)" : "transparent"}
      />
      <defs>
        <linearGradient id="dayFlameFill" x1="17" y1="34" x2="17" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7B29" />
          <stop offset="100%" stopColor="#FFC83D" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function StreakSidebarCard({ streak }: StreakSidebarCardProps) {
  const nowMs = useNow();
  const days = useMemo(() => {
    const activity = streak.activityByDate ?? {};
    if (nowMs === null) return [];
    const now = new Date(nowMs);
    const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysSinceMonday = (todayLocal.getDay() + 6) % 7;
    const monday = new Date(todayLocal);
    monday.setDate(todayLocal.getDate() - daysSinceMonday);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = getLocalDateKey(d);
      const isToday = d.getTime() === todayLocal.getTime();
      const isFuture = d.getTime() > todayLocal.getTime();
      const active = (activity[key] ?? 0) > 0;
      return {
        key,
        letter: DAY_LETTERS[d.getDay()],
        dayNumber: d.getDate(),
        isToday,
        isFuture,
        active,
      };
    });
  }, [streak.activityByDate, nowMs]);

  const currentStreak = Math.max(0, streak.currentStreakDays);
  const goalDays = getNextMilestone(currentStreak);
  const litLines =
    currentStreak === 0
      ? 0
      : currentStreak < 5
        ? currentStreak
        : Math.min(5, Math.ceil((currentStreak / goalDays) * 5));
  const remaining = Math.max(0, 5 - litLines);

  const subtitle =
    litLines === 0
      ? "Solve a problem today to light your first line of fire."
      : remaining === 0
        ? "All five lines lit! Keep coding to protect your flame."
        : `${NUMBER_WORDS[remaining]} more ${remaining === 1 ? "line" : "lines"} of fire to complete your flame.`;

  return (
    <div
      className="flex flex-col rounded-lg border border-[#0F7A5F]/25 p-6 text-white shadow-sm"
      style={{
        background:
          "linear-gradient(155deg, #141C19 0%, #0D2D24 55%, #0A4A3A 100%)",
      }}
    >
      {/* Campfire Illustration */}
      <div className="flex flex-col items-center text-center">
        <StackedFlameIllustration />

        <div className="mt-4 text-[28px] font-bold leading-none tracking-tight text-white tabular-nums">
          {currentStreak}/{goalDays}{" "}
          <span className="text-[22px] font-semibold text-white/90">days</span>
        </div>

        <p className="m-0 mt-3 max-w-[230px] text-[13px] leading-snug text-[#B3BEB9]">
          {subtitle}
        </p>
      </div>

      {/* 7-Day Week Strip (M–S) */}
      <div className="mt-5 grid grid-cols-7 items-center gap-1 text-center">
        {days.map((day) => (
          <div key={day.key} className="flex flex-col items-center gap-2">
            <span
              className={cn(
                "text-[11px] font-semibold uppercase leading-none",
                day.isToday
                  ? "text-[#FFD45C]"
                  : day.isFuture
                    ? "text-white/40"
                    : "text-white/70",
              )}
            >
              {day.letter}
            </span>

            <div
              className={cn(
                "relative flex size-[36px] items-center justify-center",
                day.isToday &&
                  !day.active &&
                  "rounded-full border border-[#FFD45C] bg-[#FFD45C]/10",
              )}
            >
              {day.active && <DayFlameBadge active={day.active} isToday={day.isToday} />}
              <span
                className={cn(
                  "relative z-10 text-[13px] font-bold leading-none tabular-nums",
                  day.active
                    ? "translate-y-[1px] text-[#141C19]"
                    : day.isToday
                      ? "text-[#FFD45C]"
                      : day.isFuture
                        ? "text-white/45"
                        : "text-white/90",
                )}
              >
                {day.dayNumber}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* CTA Button */}
      <Link
        href={COMPILER_PATH}
        className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-md bg-[var(--dash-accent)] px-4 text-[14px] font-bold text-[var(--dash-banner-from)] shadow-xs transition-colors hover:bg-[#ffdc75]"
      >
        {litLines === 0 ? "Light your flame" : "Keep it burning"}
      </Link>
    </div>
  );
}
