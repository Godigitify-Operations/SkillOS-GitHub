"use client";

import Image from "next/image";
import { Calendar } from "lucide-react";

export function CampusLicenseCard({
  allocatedSeats,
  totalSeats,
  validUntilLabel,
}: {
  allocatedSeats: number;
  totalSeats: number;
  validUntilLabel: string;
}) {
  const safeTotal = Math.max(1, totalSeats);
  const availableSeats = Math.max(0, safeTotal - allocatedSeats);
  const allocatedPct = Math.min(100, (allocatedSeats / safeTotal) * 100);

  const size = 112;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashLength = (allocatedPct / 100) * circumference;

  return (
    <section className="rounded-2xl border border-[#EEEDF5] bg-white p-4 shadow-[0px_6px_24px_0px_rgba(76,29,149,0.06)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Image
            src="/icons/institute-dashboard/campus-license.svg"
            alt=""
            width={24}
            height={24}
            className="size-6 shrink-0"
          />
          <h3 className="text-[17px] font-bold tracking-[-0.01em] text-[#111027]">
            Campus License
          </h3>
        </div>

        <span className="inline-flex items-center rounded-full bg-[#0A7531] px-3 py-1 text-[11px] font-semibold text-[#DCFCE7]">
          Active
        </span>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div className="relative flex size-[112px] shrink-0 items-center justify-center">
          <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#DCDBE8"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#3546CA"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${dashLength} ${circumference}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg leading-none font-bold text-[#111027]">
              {allocatedPct.toFixed(1)}%
            </span>
            <span className="mt-1 text-[11px] font-medium text-[#4B4A63]">Allocated</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-[#4B4A63]">
              <span className="size-2 shrink-0 rounded-[3px] bg-[#3546CA]" />
              <span>Allocated Seats</span>
            </div>
            <span className="font-semibold tabular-nums text-[#111027]">
              {allocatedSeats} / {safeTotal}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-[#4B4A63]">
              <span className="size-2 shrink-0 rounded-[3px] bg-[#DCDBE8]" />
              <span>Available Seats</span>
            </div>
            <span className="font-semibold tabular-nums text-[#111027]">{availableSeats}</span>
          </div>

          <div className="mt-0.5 flex items-center gap-2 border-t border-[#EEEDF5] pt-2.5 text-xs text-[#4B4A63]">
            <Calendar className="size-3.5 shrink-0 text-[#4B4A63]" />
            <span className="truncate">Valid till {validUntilLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
