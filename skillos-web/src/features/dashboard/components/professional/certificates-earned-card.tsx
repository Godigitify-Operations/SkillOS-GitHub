"use client";

import Image from "next/image";
import type { CertificateOverview } from "../../types/professional-dashboard";
import { toast } from "sonner";

interface Props {
  certificates: CertificateOverview;
}

/**
 * Certificates Earned Card
 * Compact, pixel-accurate to reference image:
 * - Reduced height (~225px - 235px), rounded-[18px], border #E2E8F0, background #FFE6F7
 * - Header: Icon (#959:513, 40×40 in #970067), 17px/18px semi-bold title, 12px subtitle
 * - Left Body:
 *   - "5": 38px font-semibold in #970067
 *   - "Download and share verified certificates": 12px text in #64748B
 *   - Long button: ~250px width × 40px height, rounded-[10px], #970067 background with white 12px text: "View certificates  →"
 * - Right Body:
 *   - Illustration: iso-certification/rafiki (proportional, ~210px × 150px)
 */
export function CertificatesEarnedCard({ certificates }: Props) {
  const handleView = () => {
    toast.info("Certificates viewer coming soon", { description: "It's on the way." });
  };

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-[18px] border border-[#E2E8F0] bg-[#FFE6F7] p-5 sm:p-6 min-h-[235px] sm:h-[256px]">
      {/* Header */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="relative size-[42px] sm:size-[46px] shrink-0">
          <Image
            src="/dashboard/certificates-icon.svg"
            alt="Certificates"
            width={46}
            height={46}
            priority
            className="object-contain"
          />
        </div>
        <div>
          <h2 className="text-[18px] sm:text-[19px] font-semibold text-[#0F172A] leading-tight">
            Certificates earned
          </h2>
          <p className="mt-0.5 text-[12px] sm:text-[13px] text-[#64748B]">
            Your earned certificates and achievements
          </p>
        </div>
      </div>

      {/* Main Content & Illustration */}
      <div className="relative z-10 flex items-end justify-between gap-3">
        {/* Left: Stat, subtext, long button */}
        <div className="flex flex-col justify-between min-w-0 flex-1">
          <div>
            <span className="block text-[36px] sm:text-[42px] font-semibold text-[#970067] leading-none">
              {certificates.totalCount}
            </span>
            <p className="mt-1.5 text-[12px] sm:text-[13px] text-[#64748B] max-w-[240px] leading-snug">
              Download and share verified certificates
            </p>
          </div>

          <div className="mt-3.5 sm:mt-4">
            <button
              type="button"
              onClick={handleView}
              className="inline-flex h-[40px] sm:h-[44px] w-full sm:w-[265px] max-w-full items-center justify-center rounded-[10px] bg-[#970067] border border-[#E2E8F0] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#830058] cursor-pointer shadow-xs"
            >
              View certificates  →
            </button>
          </div>
        </div>

        {/* Right: ISO Certification Illustration */}
        <div className="relative shrink-0 w-[105px] h-[90px] sm:w-[225px] sm:h-[160px] self-end -mb-1 -mr-1">
          <Image
            src="/dashboard/certificates-illustration.svg"
            alt="ISO 9001 Certificate"
            fill
            priority
            className="object-contain object-bottom"
          />
        </div>
      </div>
    </div>
  );
}
