"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

interface ProfessionalCodeStudioHeaderProps {
  onNewProject?: () => void;
}

/**
 * Working Professional Code Studio Header
 * Matches Figma Frame #452:1067 ("Top Title Row & Action Button")
 */
export function ProfessionalCodeStudioHeader({
  onNewProject,
}: ProfessionalCodeStudioHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Code Studio
        </h1>
        <p className="mt-1 text-xs text-[#64748B]">
          Code, collaborate and build all in one place.
        </p>
      </div>

      {/* New Project Action Button (#452:1073) */}
      <div>
        <button
          type="button"
          onClick={onNewProject}
          className="inline-flex h-9 w-[190px] items-center justify-center gap-2 rounded-md bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#4338CA] hover:shadow-md active:scale-95 sm:w-[211px]"
        >
          <Plus className="size-4 stroke-[2.5]" />
          <span>New Project</span>
        </button>
      </div>
    </div>
  );
}

