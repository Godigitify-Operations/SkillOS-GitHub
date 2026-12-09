"use client";

import { useEffect, useState } from "react";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import {
  Building2,
  Mail,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { useSession } from "@/lib/auth/use-session";
import { MenuType, PermissionType } from "@/services/types/enums";
import { useAdminLearnerBatches, useAdminLearners } from "../data/queries";
import { OnboardInviteWizardModal } from "./invite-modal/onboard-invite-wizard-modal";
import { StudentsRosterTable } from "./students-roster-table";
import { localDayEndExclusiveIso, localDayStartIso } from "@/lib/date-range";

export function AdminLearnersPageSkeleton() {
  return (
    <SkeletonScreen label="Loading students & institutes" className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-52 rounded-lg sm:h-9 sm:w-64" />
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
          <Skeleton className="h-4 w-72 rounded-md sm:w-96" />
        </div>
        <Skeleton className="h-10 w-52 rounded-md" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-[132px] rounded-[18px]" />
        <Skeleton className="h-[132px] rounded-[18px]" />
        <Skeleton className="h-[132px] rounded-[18px]" />
      </div>

      <Skeleton className="h-96 rounded-[18px]" />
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

  const studentFilter = columnFilters.find((f) => f.id === "student")?.value;
  const universityFilter = columnFilters.find((f) => f.id === "universityName")?.value;
  const rollNumberFilter = columnFilters.find((f) => f.id === "rollNumber")?.value;
  const statusFilter = columnFilters.find((f) => f.id === "status")?.value;
  const dateFilter = columnFilters.find((f) => f.id === "date")?.value as
    | { from?: Date; to?: Date }
    | undefined;

  const statusParam = Array.isArray(statusFilter)
    ? statusFilter.filter(Boolean).join(",") || undefined
    : typeof statusFilter === "string" && statusFilter !== "__all__"
      ? statusFilter
      : undefined;

  const {
    data: studentsData,
    isLoading: isStudentsLoading,
    refetch: refetchStudents,
  } = useAdminLearners({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch || undefined,
    student: typeof studentFilter === "string" && studentFilter.trim() ? studentFilter.trim() : undefined,
    universityId: typeof universityFilter === "string" && universityFilter !== "__all__" ? universityFilter : undefined,
    rollNumber: typeof rollNumberFilter === "string" && rollNumberFilter.trim() ? rollNumberFilter.trim() : undefined,
    status: statusParam,
    dateFrom: dateFilter?.from ? localDayStartIso(dateFilter.from) : undefined,
    dateTo: dateFilter?.to ? localDayEndExclusiveIso(dateFilter.to) : undefined,
  });

  const universities = batchData?.universities || [];
  const students = studentsData?.items || [];
  const totalCount = studentsData?.totalCount ?? 0;
  const totalEnrolled = studentsData?.totalEnrolled ?? 0;
  const totalPending = studentsData?.totalPending ?? 0;

  const handleRefreshAll = () => {
    refetchBatches();
    refetchStudents();
  };

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* 1. Header with Onboard & Invite Students Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              Manage Students
            </h1>
            <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
              All Institutions
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage enrolled learners across all institutions, public learners, and dispatch onboarding invitations.
          </p>
        </div>

        {/* CTA Trigger for Onboard & Invite Wizard */}
        {canInviteLearners && (
          <Button
            type="button"
            onClick={() => setIsInviteModalOpen(true)}
            className="h-10 gap-2 self-start rounded-md bg-brand px-4.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-brand-hover cursor-pointer sm:self-auto"
          >
            <UserPlus className="size-4" />
            <span>Onboard &amp; Invite Students</span>
          </Button>
        )}
      </div>

      {/* 2. Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col justify-between rounded-[18px] border border-brand/25 bg-gradient-to-br from-brand-tint via-muted/30 to-white p-5 shadow-[0px_4px_16px_0px_rgba(51,70,201,0.08)] dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand">
              Total Institutes
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-brand text-white shadow-xs">
              <Building2 className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            {isBatchesLoading ? (
              <Skeleton className="h-7 w-12 rounded-md" />
            ) : (
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {universities.length.toLocaleString()}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Partner institutions on SkillOS
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-emerald-200 bg-gradient-to-br from-emerald-50 via-emerald-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(16,185,129,0.08)] dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Enrolled Students
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-emerald-500 text-white shadow-xs">
              <UserCheck className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            {isStudentsLoading ? (
              <Skeleton className="h-7 w-16 rounded-md" />
            ) : (
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {totalEnrolled.toLocaleString()}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-emerald-700/80 dark:text-emerald-400/80">
            Active learners across all institutes
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-amber-200 bg-gradient-to-br from-amber-50 via-amber-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(245,158,11,0.08)] dark:border-amber-900/50 dark:from-amber-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Pending Invitations
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-amber-500 text-white shadow-xs">
              <Mail className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            {isStudentsLoading ? (
              <Skeleton className="h-7 w-12 rounded-md" />
            ) : (
              <span className="text-2xl font-bold tabular-nums text-foreground">
                {totalPending.toLocaleString()}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Awaiting learner activation
          </p>
        </div>
      </div>

      {/* 3. Learners Roster DataTable (Section 2 - Central Focus) */}
      <StudentsRosterTable
        students={students}
        totalCount={totalCount}
        universities={universities}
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

      {/* 4. The Onboard & Invite Wizard Modal */}
      <OnboardInviteWizardModal
        open={isInviteModalOpen}
        onOpenChange={setIsInviteModalOpen}
        onSuccess={handleRefreshAll}
        existingStudents={students}
      />
    </div>
  );
}
