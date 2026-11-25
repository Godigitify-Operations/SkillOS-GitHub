"use client";

import Image from "next/image";
import type { ReferralPromo } from "../../types/professional-dashboard";
import { toast } from "sonner";

interface Props {
  referral: ReferralPromo;
}

/**
 * Refer a Friend Card
 * Compact, pixel-accurate to reference image:
 * - Reduced height (~225px - 235px), rounded-[18px], border #E2E8F0, background #E1E6FD
 * - Header: Icon (#959:565, 40×40 in #3345CA), 17px/18px semi-bold title, 12px subtitle
 * - Left Body:
 *   - Heading: "Invite your network, grow together" (15px/16px font-semibold #0F172A)
 *   - Subtext: "Share Techlearns and unlock referral benefits." (11px/12px #64748B)
 *   - Long button: ~210px width × 35px height, rounded-[10px], #3446CA background with white 12px text: "Invite now  →"
 * - Right Body:
 *   - Illustration: refer-a-friend/rafiki (proportional, ~175px × 170px)
 */
export function ReferFriendCard({ referral }: Props) {
  const handleInvite = async () => {
    const inviteUrl =
      typeof window !== "undefined" ? `${window.location.origin}/auth?ref=user` : "";
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(inviteUrl);
      } catch {
        // Clipboard access failed or denied
      }
    }
    toast.success("Referral invitation link copied to clipboard!");
  };

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-[18px] border border-[#E2E8F0] bg-[#E1E6FD] p-5 sm:p-6 h-[250px] sm:h-[256px]">
      {/* Header (z-10 relative to ensure text remains clearly readable) */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="relative size-[42px] sm:size-[46px] shrink-0">
          <Image
            src="/dashboard/refer-icon.svg"
            alt="Refer a Friend"
            width={46}
            height={46}
            priority
            className="object-contain"
          />
        </div>
        <div>
          <h2 className="text-[18px] sm:text-[19px] font-semibold text-[#0F172A] leading-tight">
            Refer a friend
          </h2>
          <p className="mt-0.5 text-[12px] sm:text-[13px] text-[#64748B]">
            Invite your network and get rewards
          </p>
        </div>
      </div>

      {/* Left Body Content (Heading, subtext, button) */}
      <div className="relative z-10 flex flex-col justify-end">
        <h3 className="text-[16px] sm:text-[18px] font-semibold text-[#0F172A] leading-snug">
          {referral?.title || "Invite your network, grow together"}
        </h3>
        <p className="mt-1 text-[12px] sm:text-[13px] text-[#64748B] leading-snug">
          {referral?.description || "Share Techlearns and unlock referral benefits."}
        </p>

        <div className="mt-3.5 sm:mt-4">
          <button
            type="button"
            onClick={handleInvite}
            className="inline-flex h-[37px] w-[220px] sm:w-[230px] items-center justify-center rounded-[10px] bg-[#3446CA] border border-[#E2E8F0] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#2a38a3] cursor-pointer shadow-xs"
          >
            {referral?.ctaLabel ? `${referral.ctaLabel} →` : "Invite now →"}
          </button>
        </div>
      </div>

      {/* Right Illustration: Rafiki Refer a Friend (Figma node #959:1489, 189.4px × 218.48px) */}
      <div className="absolute right-2 sm:right-4 top-4 sm:top-5 bottom-2 sm:bottom-3 w-[180px] sm:w-[195px] pointer-events-none flex items-center justify-end">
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
