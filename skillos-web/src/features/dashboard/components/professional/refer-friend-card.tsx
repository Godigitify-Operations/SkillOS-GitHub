"use client";

import Image from "next/image";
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
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DEE3FA] bg-[#E1E6FD] p-5 sm:p-6 min-h-[235px] sm:h-[248px] shadow-xs transition-shadow hover:shadow-[0_6px_22px_-14px_rgba(52,70,202,0.22)]">
      {/* Header */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#3446CA] text-white shadow-xs">
          <UserPlus className="size-4.5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#0D1538] leading-tight">
            Refer a friend
          </h2>
          <p className="mt-0.5 text-xs text-[#5E6789]">
            Invite your network and earn rewards
          </p>
        </div>
      </div>

      {/* Left Body Content */}
      <div className="relative z-10 flex flex-col justify-end max-w-[62%] sm:max-w-[62%]">
        <p className="text-xs sm:text-[13px] text-[#5E6789] leading-relaxed">
          {referral?.description || "Invite peers to join SkillOS and grow your learning network."}
        </p>

        <div className="mt-4">
          <button
            type="button"
            onClick={handleInvite}
            className="group inline-flex h-[40px] w-full sm:w-[220px] items-center justify-center gap-2 rounded-lg bg-[#3546CA] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2a39b0] cursor-pointer shadow-xs"
          >
            <span>{referral?.ctaLabel || "Invite now"}</span>
            <FluidArrowRight
              size={14}
              strokeWidth={2.2}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </div>

      {/* Right Illustration */}
      <div className="absolute right-2 sm:right-4 top-auto bottom-2 sm:top-5 sm:bottom-3 h-[130px] sm:h-auto w-[115px] sm:w-[185px] pointer-events-none flex items-center justify-end">
        <div className="relative w-full h-full">
          <Image
            src="/dashboard/refer-friend-illustration.svg"
            alt="Refer a Friend Illustration"
            fill
            priority
            className="object-contain object-right"
          />
        </div>
      </div>
    </div>
  );
}
