"use client";

import Link from "next/link";
import { COURSES_PATH } from "@/lib/routes";
import type { LeaderboardRank } from "../../types/professional-dashboard";

export interface LeaderboardEntry {
  rank: number;
  name: string;
  points: number;
}

interface Props {
  globalRank: LeaderboardRank;
  friendsRank: LeaderboardRank;
  globalEntries?: LeaderboardEntry[];
  friendsEntries?: LeaderboardEntry[];
}

function LockedHexBadge() {
  return (
    <svg
      width="72"
      height="78"
      viewBox="0 0 72 78"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Outer faceted grey hexagon */}
      <path d="M36 2L68 20.5V57.5L36 76L4 57.5V20.5L36 2Z" fill="#7D8082" />
      {/* Light bevel top facets */}
      <path d="M36 2L68 20.5L59 25.5L36 12L13 25.5L4 20.5L36 2Z" fill="#B5B8BA" />
      {/* Inner faceted lighter hexagon */}
      <path d="M36 10L60 24V54L36 68L12 54V24L36 10Z" fill="#A6A9AB" />
      {/* Right lower shaded facet */}
      <path d="M36 39L60 24V54L36 68V39Z" fill="#929597" />
      {/* Bottom bevel */}
      <path d="M36 68L60 54L68 57.5L36 76L4 57.5L12 54L36 68Z" fill="#6F7274" />
      {/* White recessed circle */}
      <circle cx="36" cy="39" r="15.5" fill="#D4D6D7" />
      <circle cx="36" cy="39" r="12.5" fill="#F8F9FA" />
      {/* Padlock */}
      <path
        d="M31.5 37V34.5C31.5 32 33.5 30 36 30C38.5 30 40.5 32 40.5 34.5V37"
        stroke="#272A2E"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="29" y="36.5" width="14" height="10.5" rx="2.5" fill="#272A2E" />
      <circle cx="36" cy="41.5" r="1.4" fill="#F8F9FA" />
    </svg>
  );
}

export function LeaderboardCard(_props: Props) {
  return (
    <div className="flex items-center gap-4 rounded-lg bg-white p-5 shadow-xs">
      <LockedHexBadge />

      <div className="min-w-0">
        <h2 className="m-0 text-[15.5px] font-bold leading-snug tracking-tight text-[var(--dash-text)]">
          Your weekly leaderboard!
        </h2>
        <p className="m-0 mt-1 text-[13px] leading-snug text-[var(--dash-text-muted)]">
          Compete with peers to earn XP points. Stay ahead in learning.
        </p>
        <Link
          href={COURSES_PATH}
          className="mt-2 inline-block text-[13px] font-semibold text-[var(--dash-primary)] transition-colors hover:text-[var(--dash-primary-hover)] hover:underline"
        >
          Start learning today
        </Link>
      </div>
    </div>
  );
}
