"use client";

import Image from "next/image";
import { Award } from "lucide-react";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import type { CertificateOverview } from "../../types/professional-dashboard";
import { comingSoon } from "@/lib/coming-soon";

interface Props {
  certificates: CertificateOverview;
}

export function CertificatesEarnedCard({ certificates }: Props) {
  const handleView = () => {
    comingSoon("Certificates viewer");
  };

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DEE3FA] bg-[#FFE6F7] p-5 sm:p-6 min-h-[235px] sm:h-[248px] shadow-xs transition-shadow hover:shadow-[0_6px_22px_-14px_rgba(151,0,103,0.22)]">
      {/* Header */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#970067] text-white shadow-xs">
          <Award className="size-4.5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#0D1538] leading-tight">
            Certificates earned
          </h2>
          <p className="mt-0.5 text-xs text-[#704664]">
            Your earned certificates and achievements
          </p>
        </div>
      </div>

      {/* Main Content & Illustration */}
      <div className="relative z-10 flex items-end justify-between gap-3">
        <div className="flex flex-col justify-between min-w-0 flex-1">
          <div>
            <span className="block text-[36px] sm:text-[42px] font-bold text-[#970067] leading-none tabular-nums">
              {certificates.totalCount}
            </span>
            <p className="mt-1.5 text-xs text-[#704664] max-w-[230px] leading-snug">
              Download and share verified certificates
            </p>
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={handleView}
              className="group inline-flex h-[40px] w-full sm:w-[220px] max-w-full items-center justify-center gap-2 rounded-lg bg-[#970067] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#800057] cursor-pointer shadow-xs"
            >
              <span>View certificates</span>
              <FluidArrowRight
                size={14}
                strokeWidth={2.2}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </div>

        {/* Right: Illustration */}
        <div className="relative shrink-0 w-[105px] h-[90px] sm:w-[205px] sm:h-[150px] self-end -mb-1 -mr-1">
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
