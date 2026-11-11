"use client";

import { useState, useMemo } from "react";
import { FileText, ChevronRight, Calendar } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";
import { cn } from "@/lib/utils";
import type { Assignment, AssignmentStatus } from "../types/code-studio";

interface Props {
  assignments: Assignment[];
}

type FilterTab = "all" | AssignmentStatus;

/**
 * My Assignments Card matching Figma Frame #452:1252:
 * - Filter pills: All (4), Pending (2), Submitted (1), Graded (1)
 * - Assignment items with status badges, score, due dates, Upload action button, and chevron
 */
export function MyAssignmentsCard({ assignments }: Props) {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const counts = useMemo(() => {
    return {
      all: assignments.length,
      pending: assignments.filter((a) => a.status === "pending").length,
      submitted: assignments.filter((a) => a.status === "submitted").length,
      graded: assignments.filter((a) => a.status === "graded").length,
    };
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    if (activeTab === "all") return assignments;
    return assignments.filter((a) => a.status === activeTab);
  }, [assignments, activeTab]);

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
          My Assignments ({assignments.length})
        </h2>
        <button
          type="button"
          onClick={() => comingSoon("All Assignments")}
          className="text-xs font-semibold text-[#2F49E2] transition-colors hover:text-blue-800 hover:underline cursor-pointer"
        >
          View All &rarr;
        </button>
      </div>

      {/* Filter Tabs matching Figma */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer",
            activeTab === "all"
              ? "bg-[#2F49E2] text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
          )}
        >
          All ({counts.all})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("pending")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer",
            activeTab === "pending"
              ? "bg-[#2F49E2] text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
          )}
        >
          Pending ({counts.pending})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("submitted")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer",
            activeTab === "submitted"
              ? "bg-[#2F49E2] text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
          )}
        >
          Submitted ({counts.submitted})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("graded")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer",
            activeTab === "graded"
              ? "bg-[#2F49E2] text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
          )}
        >
          Graded ({counts.graded})
        </button>
      </div>

      {/* Assignment List */}
      <div className="flex flex-col divide-y divide-slate-100">
        {filteredAssignments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-xs font-medium text-slate-500">
              No {activeTab !== "all" ? activeTab : ""} assignments found.
            </p>
          </div>
        ) : (
          filteredAssignments.map((assignment) => (
            <div
              key={assignment.id}
              onClick={() => comingSoon(`Assignment: ${assignment.title}`)}
              className="group flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between cursor-pointer"
            >
              {/* Left: Icon & Meta */}
              <div className="flex items-start gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#2F49E2]">
                  <FileText className="size-5" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold text-[#0F172A] group-hover:text-[#2F49E2] transition-colors">
                    {assignment.title}
                  </span>
                  <span className="text-xs text-slate-500">
                    {assignment.subject} &bull; {assignment.instructor}
                  </span>
                  {/* Badges */}
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2F49E2]">
                      {assignment.category}
                    </span>
                    {assignment.status === "graded" && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                        Graded
                      </span>
                    )}
                    {assignment.status === "submitted" && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                        Submitted
                      </span>
                    )}
                    {assignment.status === "pending" && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Score / Upload / Due date / Chevron */}
              <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0">
                {/* Graded Score */}
                {assignment.score && (
                  <div className="flex items-baseline">
                    <span className="text-sm font-bold text-emerald-600">
                      {assignment.score.earned}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      /{assignment.score.total}
                    </span>
                  </div>
                )}

                {/* Submitted Review Status */}
                {assignment.reviewStatus && (
                  <span className="text-xs font-medium text-slate-400">
                    &mdash; {assignment.reviewStatus}
                  </span>
                )}

                {/* Pending Upload Button & Due Date */}
                {assignment.status === "pending" && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        comingSoon("Assignment Upload");
                      }}
                      className="rounded-full border border-slate-300 bg-white px-4 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 active:scale-95 cursor-pointer"
                    >
                      Upload
                    </button>
                    {assignment.dueDate && (
                      <div className="flex items-center gap-1 text-xs font-medium text-rose-500">
                        <Calendar className="size-3.5" />
                        <span>{assignment.dueDate}</span>
                      </div>
                    )}
                  </div>
                )}

                <ChevronRight className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

