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
  availableSemesters,
  allowedSemester,
  configuredSemesters,
}: Props) {
  const availableSet = availableSemesters ? new Set(availableSemesters) : null;

  return (
    <div className="w-full">
      <div className="flex w-full items-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {Array.from(new Set([...SEMESTERS.map(s => s.id), ...(configuredSemesters ?? [])])).sort((a, b) => a - b).map((id) => {
          const sem = SEMESTERS.find(s => s.id === id) ?? { id, label: `Sem ${id}` };
          const locked = allowedSemester !== undefined && sem.id !== allowedSemester;
          const isActive = selectedSemester === sem.id;
          const hasCourses = availableSet ? availableSet.has(sem.id) : false;
          return (
            <button
              key={sem.id}
              type="button"
              disabled={locked}
              title={locked ? "Only your invited semester is available" : undefined}
              onClick={() => onSelectSemester(sem.id)}
              className={cn(
                "flex h-[41px] min-w-[110px] flex-1 items-center justify-center gap-1.5 rounded-[10px] text-sm font-bold tracking-tight transition-all duration-150 sm:min-w-[120px] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                isActive
                  ? "bg-brand text-white shadow-[0px_2px_6px_rgba(47,73,226,0.35)]"
                  : "border border-slate-300 bg-white text-slate-900 font-bold hover:border-slate-400 hover:bg-slate-50",
              )}
              aria-pressed={isActive}
            >
              <span>{sem.label}</span>
              {hasCourses && (
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    isActive ? "bg-emerald-300" : "bg-emerald-500",
                  )}
                  title="Courses available"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
