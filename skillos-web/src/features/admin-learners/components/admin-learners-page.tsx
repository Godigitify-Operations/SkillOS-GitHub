"use client";

import { useEffect, useState } from "react";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import {
  GraduationCap,
  Mail,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { useSession } from "@/lib/auth/use-session";
import { MenuType, PermissionType } from "@/services/types/enums";
import { useAdminLearnerBatches, useAdminLearners } from "../data/queries";
import { OnboardInviteWizardModal } from "./invite-modal/onboard-invite-wizard-modal";
import { StudentsRosterTable } from "./students-roster-table";

export function AdminLearnersPageSkeleton() {
  return (
    <SkeletonScreen label="Loading institute students & cohorts" className="flex flex-col gap-6 p-4 sm:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-60 rounded-lg sm:h-9 sm:w-72" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-4 w-72 rounded-md sm:w-96" />
        </div>
        <Skeleton className="h-10 w-48 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>

      <Skeleton className="h-96 rounded-2xl" />

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <Skeleton className="h-5 w-48 rounded" />
          <Skeleton className="h-4 w-32 rounded" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-[108px] rounded-xl" />
          <Skeleton className="h-[108px] rounded-xl" />
          <Skeleton className="h-[108px] rounded-xl" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function AdminLearnersPage() {
  const { can } = useSession();
  const canInviteLearners = can(MenuType.ManageLearners, PermissionType.Add);
  const { data: batchData, isLoading: isBatchesLoading, refetch: refetchBatches } = useAdminLearnerBatches();
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });
  const [globalFilter, setGlobalFilter] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(globalFilter.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [globalFilter]);

  const batchFilter = columnFilters.find((f) => f.id === "cohortName")?.value;
  const statusFilter = columnFilters.find((f) => f.id === "status")?.value;

  const {
    data: studentsData,
    isLoading: isStudentsLoading,
    refetch: refetchStudents,
  } = useAdminLearners({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch || undefined,
    batchName: typeof batchFilter === "string" && batchFilter !== "__all__" ? batchFilter : undefined,
    status: typeof statusFilter === "string" && statusFilter !== "__all__" ? statusFilter : undefined,
  });

  const batches = batchData?.batches || [];
  const students = studentsData?.items || [];
  const totalCount = studentsData?.totalCount ?? 0;
  const totalEnrolled = studentsData?.totalEnrolled ?? 0;
  const totalPending = studentsData?.totalPending ?? 0;

  const handleRefreshAll = () => {
    refetchBatches();
    refetchStudents();
  };

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-8 max-w-7xl mx-auto w-full">
      {/* 1. Header with Onboard & Invite Students Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Manage Learners
            </h1>
            <span className="rounded-full bg-brand-soft/50 px-2.5 py-0.5 text-xs font-semibold text-brand">
              All Institutions
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage enrolled learners across all institutions, public learners, and dispatch onboarding invitations.
          </p>
        </div>

        {/* CTA Trigger for Onboard & Invite Wizard */}
        {canInviteLearners && (
          <Button
            type="button"
            onClick={() => setIsInviteModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand/90 cursor-pointer"
          >
            <UserPlus className="size-4" />
            <span>Onboard &amp; Invite Students</span>
          </Button>
        )}
      </div>

      {/* 2. Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Users className="size-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Cohorts
            </span>
            {isBatchesLoading ? (
              <Skeleton className="h-7 w-12 rounded-md mt-1" />
            ) : (
              <span className="text-xl sm:text-2xl font-bold text-slate-900">
                {batches.length}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <UserCheck className="size-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Enrolled Students
            </span>
            {isStudentsLoading ? (
              <Skeleton className="h-7 w-16 rounded-md mt-1" />
            ) : (
              <span className="text-xl sm:text-2xl font-bold text-slate-900">
                {totalEnrolled}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Mail className="size-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Pending Invitations
            </span>
            {isStudentsLoading ? (
              <Skeleton className="h-7 w-12 rounded-md mt-1" />
            ) : (
              <span className="text-xl sm:text-2xl font-bold text-slate-900">
                {totalPending}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Students Roster DataTable (Section 2 - Central Focus) */}
      <StudentsRosterTable
        students={students}
        totalCount={totalCount}
        cohorts={batches}
        isLoading={isStudentsLoading}
        pagination={pagination}
        onPaginationChange={setPagination}
        globalFilter={globalFilter}
        onGlobalFilterChange={(updater) => {
          setGlobalFilter(updater);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        columnFilters={columnFilters}
        onColumnFiltersChange={(updater) => {
          setColumnFilters(updater);
          setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }}
        onOpenInviteModal={() => setIsInviteModalOpen(true)}
      />

      {/* 4. Configured Cohorts & Batches (Section 3) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <h2 className="text-base font-bold text-slate-900">Configured Cohorts &amp; Batches</h2>
          <span className="text-xs text-slate-500 font-medium">
            {batchData?.universityId ? `Active in ${batchData.universityName}` : "Public & Global Cohorts"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isBatchesLoading ? (
            <>
              <Skeleton className="h-[108px] rounded-xl" />
              <Skeleton className="h-[108px] rounded-xl" />
              <Skeleton className="h-[108px] rounded-xl" />
            </>
          ) : (
            batches.map((batch) => (
              <div
                key={batch.name}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 transition-all hover:bg-white hover:border-slate-300 hover:shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                      <GraduationCap className="size-5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-slate-900">{batch.name}</span>
                      <span className="text-xs text-slate-500">
                        {batch.code ? (
                          <span className="font-mono text-[0.6875rem] font-semibold text-brand bg-brand/5 px-1.5 py-0.5 rounded-md border border-brand/20">
                            {batch.code}
                          </span>
                        ) : (
                          "Academic Cohort"
                        )}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 border border-slate-200">
                    {batch.studentCount} students
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Status</span>
                  <span className="font-semibold text-emerald-600">Active</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 5. The Onboard & Invite Wizard Modal */}
      <OnboardInviteWizardModal
        open={isInviteModalOpen}
        onOpenChange={setIsInviteModalOpen}
        onSuccess={handleRefreshAll}
        existingStudents={students}
      />
    </div>
  );
}
