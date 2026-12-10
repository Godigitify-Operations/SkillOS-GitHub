"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  GraduationCap,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { instituteBatchDetailPath } from "@/lib/routes";
import {
  CohortType,
  type CohortListItemDto,
  type CohortSummaryDto,
} from "@/services/cohorts-api";
import { CohortStatusBadge } from "./cohort-badges";

interface Props {
  summary?: CohortSummaryDto;
  recentBatches: CohortListItemDto[];
  isLoading: boolean;
  onCreateBatch: () => void;
  onNavigateTab: (tab: "batches" | "roster" | "mentors") => void;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function BatchesOverviewTab({
  summary,
  recentBatches,
  isLoading,
  onCreateBatch,
  onNavigateTab,
}: Props) {
  const statusCounts = {
    open: summary?.openCount ?? 0,
    inProgress: summary?.inProgressCount ?? 0,
    draft: summary?.draftCount ?? 0,
    completed: summary?.completedCount ?? 0,
    cancelled: summary?.cancelledCount ?? 0,
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Left 2 cols: Recent Batches */}
      <div className="lg:col-span-2 rounded-[18px] border border-border bg-card p-5 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.05)]">
        <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <GraduationCap className="size-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">Recent Batches</h2>
              <p className="text-xs text-muted-foreground">
                Latest academic cohorts across your institute
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onNavigateTab("batches")}
            className="gap-1.5 text-xs font-semibold text-brand hover:text-brand cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="size-3.5" />
          </Button>
        </div>

        {isLoading ? (
          <div className="mt-4 flex flex-col gap-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : recentBatches.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Users className="size-8 text-muted-foreground" />
            <div>
              <p className="text-sm font-semibold text-foreground">No batches created yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create your first academic batch to enroll students and assign faculty mentors.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={onCreateBatch}
              className="gap-1.5 rounded-lg bg-brand text-white hover:bg-brand-hover cursor-pointer"
            >
              <Plus className="size-4" />
              <span>Create a Batch</span>
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-2.5">
            {recentBatches.slice(0, 5).map((batch) => {
              const mentorCount = batch.mentorCount ?? (batch.leadInstructorName ? 1 : 0);
              return (
                <Link
                  key={batch.id}
                  href={instituteBatchDetailPath(batch.id)}
                  className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/20 p-3.5 transition-colors hover:border-brand/40 hover:bg-brand-tint/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {batch.name}
                      </span>
                      <CohortStatusBadge status={batch.status} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        {batch.cohortType === CohortType.University
                          ? batch.programmeName || batch.programmeCode || "University Batch"
                          : batch.courseName || "Public Batch"}
                      </span>
                      {(() => {
                        const sems = batch.semesters?.length
                          ? batch.semesters
                          : batch.currentSemester
                            ? [batch.currentSemester]
                            : [];
                        return sems.length > 0 ? (
                          <span>• {sems.map((s) => `Sem ${s}`).join(", ")}</span>
                        ) : null;
                      })()}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3" />
                        {formatShortDate(batch.startDate)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-xs font-semibold tabular-nums text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" />
                      {batch.enrolledCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="size-3.5" />
                      {mentorCount}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Right col: Quick Actions & Breakdown */}
      <div className="flex flex-col gap-5">
        <div className="rounded-[18px] border border-border bg-card p-5 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.05)]">
          <h2 className="text-[15px] font-semibold text-foreground">Quick Actions</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Jump directly to common batch workflows
          </p>
          <div className="mt-4 flex flex-col gap-2.5">
            <Button
              type="button"
              onClick={onCreateBatch}
              className="w-full justify-between rounded-xl bg-brand text-white hover:bg-brand-hover cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Plus className="size-4" />
                Create a Batch
              </span>
              <ArrowRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigateTab("roster")}
              className="w-full justify-between rounded-xl cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Users className="size-4 text-purple-600" />
                Student Roster ({summary?.totalStudents ?? 0})
              </span>
              <ArrowRight className="size-4 text-muted-foreground" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigateTab("mentors")}
              className="w-full justify-between rounded-xl cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <UserCheck className="size-4 text-amber-600" />
                Faculty Mentors ({summary?.assignedFaculty ?? 0})
              </span>
              <ArrowRight className="size-4 text-muted-foreground" />
            </Button>
          </div>
        </div>

        <div className="rounded-[18px] border border-border bg-card p-5 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.05)]">
          <div className="flex items-center gap-2">
            <BookOpen className="size-4 text-brand" />
            <h2 className="text-[15px] font-semibold text-foreground">Batch Status Summary</h2>
          </div>
          <div className="mt-4 flex flex-col gap-2.5 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
              <span className="font-medium text-foreground">Open</span>
              <span className="font-semibold tabular-nums text-emerald-600">{statusCounts.open}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
              <span className="font-medium text-foreground">In Progress</span>
              <span className="font-semibold tabular-nums text-brand">{statusCounts.inProgress}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
              <span className="font-medium text-foreground">Draft</span>
              <span className="font-semibold tabular-nums text-muted-foreground">{statusCounts.draft}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
              <span className="font-medium text-foreground">Completed</span>
              <span className="font-semibold tabular-nums text-foreground">{statusCounts.completed}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
              <span className="font-medium text-foreground">Cancelled</span>
              <span className="font-semibold tabular-nums text-rose-600">{statusCounts.cancelled}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
