"use client";

import { cn } from "@/lib/utils";

interface Props {
  selectedSemester: number;
  onSelectSemester: (semester: number) => void;
  availableSemesters?: number[];
  allowedSemester?: number;
  configuredSemesters?: number[];
}

const SEMESTERS = [
  { id: 1, label: "1st Sem" },
  { id: 2, label: "2nd Sem" },
  { id: 3, label: "3rd Sem" },
  { id: 4, label: "4th Sem" },
  { id: 5, label: "5th Sem" },
  { id: 6, label: "6th Sem" },
  { id: 7, label: "7th Sem" },
  { id: 8, label: "8th Sem" },
];

/**
 * SemesterFilterPills matching Figma Nodes #338:5923 - #338:5937:
 * Interactive 8-semester pill bar with custom blue highlight for the active semester.
 */
export function SemesterFilterPills({
  selectedSemester,
  onSelectSemester,
  allowedSemester,
  configuredSemesters,
}: Props) {
  return (
    <div
      role="tablist"
      aria-label="Semester tabs"
      className="w-full border-b border-slate-200"
    >
      <div className="flex w-full items-center justify-between gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {Array.from(new Set([...SEMESTERS.map(s => s.id), ...(configuredSemesters ?? [])])).sort((a, b) => a - b).map((id) => {
          const sem = SEMESTERS.find(s => s.id === id) ?? { id, label: `Sem ${id}` };
          const locked = allowedSemester !== undefined && sem.id !== allowedSemester;
          const isActive = selectedSemester === sem.id;
          return (
            <button
              key={sem.id}
              type="button"
              role="tab"
              disabled={locked}
              title={locked ? "Only your invited semester is available" : undefined}
              onClick={() => onSelectSemester(sem.id)}
              className={cn(
                "relative inline-flex min-w-[84px] flex-1 shrink-0 items-center justify-center whitespace-nowrap px-2 pb-3 pt-1 text-[13px] transition-colors cursor-pointer disabled:cursor-not-allowed",
                isActive
                  ? "font-semibold text-[#3546CA] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3546CA]"
                  : locked
                    ? "font-medium text-slate-400"
                    : "font-medium text-slate-600 hover:text-slate-900",
              )}
              aria-selected={isActive}
            >
              <span>{sem.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
