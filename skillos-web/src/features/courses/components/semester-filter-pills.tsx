"use client";

import { cn } from "@/lib/utils";

interface Props {
  selectedSemester: number;
  onSelectSemester: (semester: number) => void;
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
export function SemesterFilterPills({ selectedSemester, onSelectSemester }: Props) {
  return (
    <div className="w-full max-w-[1082px]">
      <div className="flex w-full items-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {SEMESTERS.map((sem) => {
          const isActive = selectedSemester === sem.id;
          return (
            <button
              key={sem.id}
              type="button"
              onClick={() => onSelectSemester(sem.id)}
              className={cn(
                "flex h-[41px] min-w-[110px] flex-1 items-center justify-center rounded-[10px] text-sm font-bold tracking-tight transition-all duration-150 sm:min-w-[120px]",
                isActive
                  ? "bg-[#2F49E2] text-white shadow-[0px_2px_6px_rgba(47,73,226,0.35)]"
                  : "border border-[#E3E3E3] bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/70",
              )}
              aria-pressed={isActive}
            >
              {sem.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
