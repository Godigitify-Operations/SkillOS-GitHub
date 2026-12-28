"use client";

import { UserPlus } from "lucide-react";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import type { ReferralPromo } from "../../types/professional-dashboard";
import { comingSoon } from "@/lib/coming-soon";

interface Props {
  referral: ReferralPromo;
}

export function ReferFriendCard({ referral }: Props) {
  const handleInvite = () => {
    comingSoon("Refer a friend");
  };

  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-[var(--dash-primary)]/20 bg-[var(--dash-primary-soft)]/70 px-5 py-4 shadow-xs sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--dash-primary)] text-white shadow-xs">
          <UserPlus className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 className="m-0 text-[15px] font-bold leading-tight text-[var(--dash-text)]">
            Refer a friend
          </h2>
          <p className="m-0 mt-0.5 text-[12.5px] text-[var(--dash-text-muted)]">
            {referral?.description || "Invite peers to join SkillOS and earn rewards."}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleInvite}
        className="group inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--dash-primary)] px-4 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[var(--dash-primary-hover)]"
      >
        <span>{referral?.ctaLabel || "Invite now"}</span>
        <FluidArrowRight
          size={13}
          strokeWidth={2.2}
          className="transition-transform group-hover:translate-x-0.5"
        />
      </button>
    </div>
  );
}
