"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ModuleDto } from "@/services/courses-api";

interface CourseCurriculumAccordionProps {
  modules: ModuleDto[];
  totalModules: number;
  durationWeeks: number;
  totalHours: number;
}

export function CourseCurriculumAccordion({
  modules,
  totalModules,
  durationWeeks,
  totalHours,
}: CourseCurriculumAccordionProps) {
  const [openModuleIds, setOpenModuleIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (modules[0]) initial.add(modules[0].id);
    return initial;
  });

  const toggleModule = (id: string) => {
    setOpenModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section id="curriculum" className="scroll-mt-40">
      {/* Header Row */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-sans text-lg font-bold tracking-tight text-foreground sm:text-[20px]">
            Course curriculum
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            A structured, hands-on learning path with guided lessons and
            practical labs.
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center self-start rounded-lg border border-brand-soft-20 bg-brand-soft/50 px-3 py-1.5 text-[11px] font-semibold text-brand shadow-2xs">
          {totalModules} Modules • {durationWeeks} Weeks • {totalHours}+ Hours
        </div>
      </div>

      {/* Separate Rounded White Module Cards */}
      <div className="mt-4 flex flex-col gap-2.5">
        {modules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card px-5 py-8 text-center text-xs text-muted-foreground">
            Curriculum modules are being finalized for this course.
          </div>
        ) : (
          modules.map((mod) => {
            const isOpen = openModuleIds.has(mod.id);
            return (
              <div
                key={mod.id}
                className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => toggleModule(mod.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-slate-50/70 cursor-pointer sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {isOpen ? (
                      <ChevronDown className="size-4 shrink-0 text-brand" />
                    ) : (
                      <ChevronRight className="size-4 shrink-0 text-slate-400" />
                    )}
                    <span className="text-xs font-bold text-foreground sm:text-[13.5px]">
                      {mod.title}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {mod.lessonCountSummary && (
                      <span className="text-[11px] font-medium text-slate-500 sm:text-xs">
                        {mod.lessonCountSummary}
                      </span>
                    )}
                    {isOpen ? (
                      <ChevronUp className="size-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="size-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && mod.lessons.length > 0 && (
                  <div className="divide-y divide-slate-100 border-t border-slate-100 bg-white">
                    {mod.lessons.map((lesson, lIdx) => {
                      const isPrimaryPreview =
                        lesson.isFreePreview && lIdx === 0;
                      const isLab = lesson.lessonType
                        .toLowerCase()
                        .includes("lab");

                      return (
                        <div
                          key={lesson.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "flex size-7 shrink-0 items-center justify-center rounded-full",
                                isPrimaryPreview
                                  ? "bg-brand text-white shadow-xs"
                                  : lesson.isFreePreview
                                    ? "border border-brand-soft-50 bg-brand-soft text-brand"
                                    : "border border-slate-200 bg-slate-50 text-slate-400",
                              )}
                            >
                              <Play
                                className={cn(
                                  "ml-0.5 size-3",
                                  isPrimaryPreview
                                    ? "fill-white"
                                    : "fill-current",
                                )}
                              />
                            </span>

                            <span className="min-w-7 shrink-0 text-[11px] font-semibold tabular-nums text-slate-400">
                              {lesson.lessonNumber}
                            </span>

                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "text-xs font-medium text-slate-700 sm:text-[13px]",
                                  lesson.isFreePreview && "text-foreground",
                                )}
                              >
                                {lesson.title}
                              </span>

                              {isLab && (
                                <span className="rounded-sm bg-tint-lavender px-2 py-0.5 text-[10px] font-semibold text-brand-deep">
                                  Lab
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="shrink-0 text-xs font-medium tabular-nums text-slate-400">
                            {lesson.durationFormatted}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
