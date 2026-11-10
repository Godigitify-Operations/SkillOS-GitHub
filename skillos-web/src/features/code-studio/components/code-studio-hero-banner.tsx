"use client";

import Image from "next/image";

/**
 * Code Studio Hero Banner matching Figma Frame #452:1252:
 * 1160px width responsive banner with smiling college students,
 * floating 3D graduation cap, and code card icons.
 */
export function CodeStudioHeroBanner() {
  return (
    <div className="relative w-full overflow-hidden rounded-[20px] border border-indigo-100 bg-gradient-to-r from-[#F7F4FE] via-[#EDEAFF] to-[#F1F4FE] shadow-[0px_4px_20px_rgba(99,102,241,0.06)] lg:rounded-[24px]">
      <div className="relative aspect-[2162/327] w-full min-h-[140px] sm:min-h-[170px] lg:min-h-[190px]">
        <Image
          src="/code-studio/code-studio-hero-banner.png"
          alt="Techlearns University Student Code Studio Banner"
          fill
          priority
          sizes="(max-width: 1200px) 100vw, 1160px"
          className="object-cover object-center"
        />
      </div>
    </div>
  );
}

