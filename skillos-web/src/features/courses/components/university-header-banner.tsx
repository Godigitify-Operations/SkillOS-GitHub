"use client";

import Image from "next/image";

interface Props {
  universityName?: string;
  degreeName?: string;
  logoUrl?: string;
}

/**
 * University Degree Info Banner matching Figma Node #338:5915 & Screenshot:
 * Clean white card with Chandigarh University logo, institution title,
 * and academic degree specialization.
 */
export function UniversityHeaderBanner({
  universityName = "Chandigarh University",
  degreeName = "B.tch Computer Science and Engineering",
  logoUrl = "/courses/university-logo.webp",
}: Props) {
  return (
    <div className="flex w-full items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0px_1px_3px_rgba(0,0,0,0.02)] sm:px-5 sm:py-3.5">
      {/* University Crest Box (#338:5921) */}
      <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
        <Image
          src={logoUrl}
          alt={universityName}
          width={44}
          height={44}
          className="size-full object-contain"
          priority
        />
      </div>

      {/* University & Degree Details (#338:5917 - #338:5920) */}
      <div className="flex flex-col">
        <h2 className="font-sans text-[15px] font-bold tracking-tight text-slate-900">
          {universityName}
        </h2>
        <span className="text-xs font-semibold text-slate-700">{degreeName}</span>
      </div>
    </div>
  );
}
