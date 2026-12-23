"use client";

import { useState } from "react";
import Image from "next/image";
import { Trophy, Award } from "lucide-react";
import type { LeaderboardRank } from "../../types/professional-dashboard";
import { cn } from "@/lib/utils";

interface Props {
  globalRank: LeaderboardRank;
  friendsRank: LeaderboardRank;
}

export function LeaderboardCard({ globalRank, friendsRank }: Props) {
  const [tab, setTab] = useState<"global" | "friends">("global");
  const activeRank = tab === "global" ? globalRank : friendsRank;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-[#E5F8EF] p-5 shadow-xs transition-shadow hover:shadow-[0_6px_22px_-14px_rgba(14,158,84,0.2)] sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0E9E54] text-white shadow-xs">
            <Trophy className="size-4.5" />
          </div>
          <div>
            <h2 className="font-heading text-base font-bold text-[#0D1538]">
              Leaderboard
            </h2>
            <p className="text-xs text-[#2E5E46]">Your current ranking</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex items-center gap-0.5 rounded-full border border-[#0E9E54]/20 bg-white/70 p-0.5">
          <button
            type="button"
            onClick={() => setTab("global")}
            className={cn(
              "rounded-full px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer",
              tab === "global"
                ? "bg-[#0E9E54] text-white shadow-2xs"
                : "text-[#2E5E46] hover:text-[#0D1538]"
            )}
          >
            Global
          </button>

          <button
            type="button"
            onClick={() => setTab("friends")}
            className={cn(
              "rounded-full px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer",
              tab === "friends"
                ? "bg-[#0E9E54] text-white shadow-2xs"
                : "text-[#2E5E46] hover:text-[#0D1538]"
            )}
          >
            Friends
          </button>
        </div>
      </div>

      {/* Rank Strip */}
      <div className="mt-5 flex items-center justify-between rounded-xl border border-[#0E9E54]/15 bg-white/90 px-4 py-3.5 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <span className="shrink-0 rounded-lg bg-[#E5F8EF] px-2.5 py-1 text-xs font-bold text-[#0E9E54] tabular-nums">
            {activeRank.rank > 0 ? `#${activeRank.rank}` : "Unranked"}
          </span>

          <div className="relative size-9 shrink-0 overflow-hidden rounded-full border border-[#E1E7FA] bg-white">
            <Image
              src={activeRank.avatarUrl || "/dashboard/hero-learner-avatar.webp"}
              alt={activeRank.userName}
              fill
              className="object-contain"
            />
          </div>

          <span className="truncate text-xs sm:text-sm font-semibold text-[#0D1538]">
            {activeRank.userName}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-[#0E9E54] tabular-nums">
          <Award className="size-4 text-amber-500" />
          <span>{activeRank.points.toLocaleString()} pts</span>
        </div>
      </div>
    </div>
  );
}

