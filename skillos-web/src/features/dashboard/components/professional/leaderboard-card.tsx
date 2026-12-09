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
    <div className="flex h-full flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-[#E5F8EF] p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-[46px] shrink-0 items-center justify-center rounded-[9px] bg-[#149D4A] text-white shadow-xs">
            <Trophy className="size-5" />
          </div>
          <h2 className="font-heading text-base font-bold text-[#0F172A] sm:text-lg">
            Leaderboard · My position
          </h2>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab("global")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer",
            tab === "global"
              ? "bg-[#149D4A] text-white shadow-xs"
              : "border border-[#149D4A] bg-[#F8FAFC] text-[#149D4A] hover:bg-emerald-50"
          )}
        >
          GLOBAL
        </button>

        <button
          type="button"
          onClick={() => setTab("friends")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer",
            tab === "friends"
              ? "bg-[#149D4A] text-white shadow-xs"
              : "border border-[#149D4A] bg-[#F8FAFC] text-[#149D4A] hover:bg-emerald-50"
          )}
        >
          FRIENDS
        </button>
      </div>

      {/* Rank Strip */}
      <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#149D4A] px-5 py-3 text-white shadow-md">
        <div className="flex items-center gap-3">
          <span className="text-base font-extrabold tracking-tight sm:text-lg">
            #{activeRank.rank}
          </span>

          <div className="relative size-9 overflow-hidden rounded-full border-2 border-white/60 bg-white">
            <Image
              src={activeRank.avatarUrl || "/dashboard/hero-learner-avatar.webp"}
              alt={activeRank.userName}
              fill
              className="object-contain"
            />
          </div>

          <span className="text-xs sm:text-sm font-semibold">
            {activeRank.userName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <Award className="size-4 text-amber-300" />
          <span>{activeRank.points.toLocaleString()} pts</span>
        </div>
      </div>
    </div>
  );
}

