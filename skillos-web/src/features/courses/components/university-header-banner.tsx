"use client";

import Image from "next/image";
import { Building2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  const activeValue = activeProgramme ? String(activeProgramme.id) : "";
  const activeLabel = activeProgramme
    ? `${activeProgramme.name}${activeProgramme.courseCount > 0 ? ` (${activeProgramme.courseCount})` : ""}`
    : "Select department";

  return (
    <div className="flex w-full flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0px_1px_3px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:px-5 sm:py-3.5">
      <div className="flex items-center gap-4">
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

        {/* University & Department Details (#338:5917 - #338:5920) */}
        <div className="flex flex-col">
          <h2 className="font-sans text-[15px] font-bold tracking-tight text-slate-900">
            {universityName}
          </h2>
          <span className="text-xs font-semibold text-slate-700">{degreeName}</span>
        </div>
      </div>

      {/* Department Dropdown Selector */}
      {programmes.length > 0 && (
        <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-slate-700">
            <Building2 className="size-3.5 text-brand" />
            <span>Department</span>
          </span>
          <Select
            value={activeValue}
            onValueChange={(value) => {
              if (value) onSelectProgramme?.(Number(value));
            }}
          >
            <SelectTrigger
              size="default"
              aria-label="Select Department"
              className="h-[38px] w-full min-w-[260px] rounded-xl border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 shadow-2xs sm:w-[320px]"
            >
              <SelectValue>{activeLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="w-auto min-w-[320px]">
              {programmes.map((prog) => (
                <SelectItem
                  key={prog.id}
                  value={String(prog.id)}
                  className="pr-8 text-xs font-semibold"
                >
                  {prog.name}
                  {prog.courseCount > 0 ? ` (${prog.courseCount})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
