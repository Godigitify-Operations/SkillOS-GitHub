"use client";

import Image from "next/image";
import { Building2, GraduationCap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProgrammeOptionDto } from "@/services/courses-api";

interface Props {
  universityName?: string;
  degreeName?: string;
  logoUrl?: string;
  programmes?: ProgrammeOptionDto[];
  selectedProgrammeId?: number;
  onSelectProgramme?: (programmeId: number) => void;
  isLoading?: boolean;
}

/**
 * University Degree & Department Info Banner matching Figma Node #338:5915:
 * Displays university crest, institution title, active department/programme,
 * and a department dropdown selector using the shared UI Select component.
 * Includes skeleton state for when university metadata is fetching.
 */
export function UniversityHeaderBanner({
  universityName = "University Catalogue",
  degreeName = "B.Tech Computer Science and Engineering",
  logoUrl = "/courses/university-logo.webp",
  programmes = [],
  selectedProgrammeId,
  onSelectProgramme,
  isLoading = false,
}: Props) {
  if (isLoading) {
    return (
      <div className="flex w-full flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0px_1px_3px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:px-5 sm:py-3.5">
        <div className="flex items-center gap-4">
          <Skeleton className="size-12 shrink-0 rounded-lg" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-44 rounded-md" />
            <Skeleton className="h-3.5 w-60 rounded-md" />
          </div>
        </div>
        <Skeleton className="h-[38px] w-full rounded-xl sm:w-[280px]" />
      </div>
    );
  }

  const activeProgramme =
    programmes.find((p) => p.id === selectedProgrammeId) ?? programmes[0];

  return (
    <div className="flex w-full flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-[#F8FAFF] via-white to-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-5 sm:py-4">
      <div className="flex items-center gap-3.5">
        {/* University Crest Box (#338:5921) */}
        <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
          <Image
            src={logoUrl}
            alt={universityName}
            width={44}
            height={44}
            className="size-full object-contain"
            priority
          />
        </div>

        {/* University & Department Details (#338:5917 - #338:5920) */}
        <div className="flex flex-col">
          <h2 className="font-sans text-[15px] font-bold tracking-tight text-[#0D0F12]">
            {universityName}
          </h2>
          <span className="mt-0.5 text-xs font-medium text-slate-600">{degreeName}</span>
        </div>
      </div>

      {/* Department Pill (static, no dropdown) or Catalogue Status */}
      {activeProgramme ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-slate-700">
            <Building2 className="size-3.5 text-[#3546CA]" />
            <span>Department</span>
          </span>
          <span className="inline-flex h-[38px] items-center rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-900 shadow-2xs">
            {activeProgramme.name}
          </span>
        </div>
      ) : (
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#3546CA]">
          <GraduationCap className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Academic Catalogue</span>
        </div>
      )}
    </div>
  );
}
