"use client";

import Image from "next/image";
import type { SkillPassportProfile } from "../../types/professional-dashboard";
import { toast } from "sonner";

interface Props {
  passport: SkillPassportProfile;
}

/**
 * Skill Passport™ Card
 * Pixel-accurate to Figma #959:253:
 * - Background: #E5F8EF (soft mint)
 * - Border: #DEE3FA, borderRadius: 16px (rounded-2xl)
 * - Green document icon in #0A8138 container
 * - 3D Learning Platform Illustration (C++, JS, HTML blocks)
 * - Verified skills checklist (Python, REST APIs, SQL) + "+3 more" badge
 * - 1px vertical divider
 * - QR code placeholder and clean "Share Profile" button in #3749E8
 */
export function SkillPassportCard({ passport }: Props) {
  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(passport.shareUrl);
      toast.success("Skill Passport link copied to clipboard!");
    } else {
      toast.info(`Profile Link: ${passport.shareUrl}`);
    }
  };

  return (
    <div className="flex h-full min-h-[255px] flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-[#E5F8EF] p-5 sm:p-5.5 shadow-xs">
      {/* 1. Header */}
      <div className="flex items-center gap-3">
        <div className="relative size-[34px] shrink-0">
          <Image
            src="/dashboard/skill-passport-icon.svg"
            alt="Skill Passport Icon"
            width={34}
            height={34}
            priority
            className="object-contain"
          />
        </div>

        <div>
          <h2 className="text-base font-bold text-[#0D1538]">
            Skill Passport™
          </h2>
          <p className="text-xs text-[#5E6789]">
            Your verified, shareable skill profile.
          </p>
        </div>
      </div>

      {/* 2. Main Content Layout: 3D Illustration + Skills + Divider + QR & Button */}
      <div className="my-auto flex flex-col items-center justify-around gap-4 pt-3 sm:flex-row sm:justify-center sm:gap-4 lg:gap-6 sm:pt-1">
        {/* Left: 3D Learning Platform Illustration (Figma #959:266) */}
        <div className="relative h-[93px] w-[112px] shrink-0">
          <Image
            src="/dashboard/skill-passport-illustration.svg"
            alt="Skill Passport"
            fill
            priority
            className="object-contain"
          />
        </div>

        {/* Center: Verified Skills Checklist (Figma #959:267) */}
        <div className="space-y-2">
          {passport.verifiedSkills.map((skill) => (
            <div key={skill} className="flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-[#0E9E54]">
              <svg className="size-4 shrink-0" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="8" fill="#0E9E54" />
                <path d="M5.5 9.2L7.8 11.5L12.5 6.8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{skill}</span>
            </div>
          ))}

          {passport.additionalSkillsCount > 0 && (
            <div className="pt-0.5">
              <span className="inline-block rounded-full bg-[#C3ECD7] border border-[#0E9E54]/20 px-3.5 py-1 text-xs font-semibold text-[#0E9E54]">
                +{passport.additionalSkillsCount} more
              </span>
            </div>
          )}
        </div>

        {/* Vertical Divider (Figma #959:282) */}
        <div className="hidden h-32 w-px bg-black/10 sm:block" />

        {/* Right: QR Code & Share Button (Figma #959:259) */}
        <div className="flex flex-col items-center gap-2.5 shrink-0">
          <div className="relative h-[78px] w-[80px] shrink-0">
            <Image
              src="/dashboard/skill-passport-qr.svg"
              alt="Skill Passport QR Code"
              fill
              priority
              className="object-contain"
            />
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="flex h-[30px] w-[98px] items-center justify-center rounded-lg border border-[#DEE3FA] bg-white text-[11px] font-semibold text-[#3749E8] shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Share Profile
          </button>
        </div>
      </div>
    </div>
  );
}
