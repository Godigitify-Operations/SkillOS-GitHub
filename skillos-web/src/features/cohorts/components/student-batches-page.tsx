"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import {
  BookOpen,
  FileText,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CohortStatus, type CohortListItemDto } from "@/services/cohorts-api";
import { instituteBatchDetailPath } from "@/lib/routes";
import { useCohorts } from "../data/queries";
import { useDeleteCohort, useUpdateCohortStatus } from "../data/mutations";
import { localDayEndExclusiveIso, localDayStartIso } from "@/lib/date-range";
import { BatchesDataTable } from "./batches-data-table";
import { CohortFormModal } from "./cohort-form-modal";
import { AddCohortStudentsModal } from "./add-cohort-students-modal";
import { InviteMentorsModal } from "./invite-mentors-modal";
import { StudentRosterTab } from "./student-roster-tab";
import { FacultyMentorsTab } from "./faculty-mentors-tab";
import { BatchesOverviewTab } from "./batches-overview-tab";

type TabKey = "overview" | "batches" | "roster" | "mentors" | "tests";

export function StudentBatchesPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("batches");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCohort, setEditingCohort] = useState<CohortListItemDto | null>(null);
  const [addStudentTarget, setAddStudentTarget] = useState<CohortListItemDto | null>(null);
  const [inviteMentorTarget, setInviteMentorTarget] = useState<CohortListItemDto | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { type: "cancel"; cohort: CohortListItemDto }
    | { type: "delete"; cohort: CohortListItemDto }
    | null
  >(null);

  const updateStatusMutation = useUpdateCohortStatus();
  const deleteCohortMutation = useDeleteCohort();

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

  const nameFilter = columnFilters.find((f) => f.id === "name")?.value;
  const programFilter = columnFilters.find((f) => f.id === "program")?.value;
  const semesterFilter = columnFilters.find((f) => f.id === "semester")?.value;
  const studentsFilter = columnFilters.find((f) => f.id === "students")?.value as
    | [number?, number?]
    | undefined;
  const mentorsFilter = columnFilters.find((f) => f.id === "mentors")?.value as
    | [number?, number?]
    | undefined;
  const coursesFilter = columnFilters.find((f) => f.id === "courses")?.value;
  const statusFilter = columnFilters.find((f) => f.id === "status")?.value;
  const createdAtFilter = columnFilters.find((f) => f.id === "createdAt")?.value as
    | { from?: Date; to?: Date }
    | undefined;

  const { data, isLoading, refetch } = useCohorts({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch || undefined,
    name: typeof nameFilter === "string" && nameFilter.trim() ? nameFilter.trim() : undefined,
    programmeId: typeof programFilter === "string" && programFilter !== "__all__" ? Number(programFilter) : undefined,
    semester: typeof semesterFilter === "string" && semesterFilter !== "__all__" ? Number(semesterFilter) : undefined,
    status: typeof statusFilter === "string" && statusFilter !== "__all__" ? (Number(statusFilter) as CohortStatus) : undefined,
    minStudents: Array.isArray(studentsFilter) ? studentsFilter[0] : undefined,
    maxStudents: Array.isArray(studentsFilter) ? studentsFilter[1] : undefined,
    minMentors: Array.isArray(mentorsFilter) ? mentorsFilter[0] : undefined,
    maxMentors: Array.isArray(mentorsFilter) ? mentorsFilter[1] : undefined,
    course: typeof coursesFilter === "string" && coursesFilter.trim() ? coursesFilter.trim() : undefined,
    createdFrom: createdAtFilter?.from ? localDayStartIso(createdAtFilter.from) : undefined,
    createdTo: createdAtFilter?.to ? localDayEndExclusiveIso(createdAtFilter.to) : undefined,
  });

  const summary = data?.summary;
  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;

  const statusLabels: Record<CohortStatus, string> = {
    [CohortStatus.Draft]: "Draft",
    [CohortStatus.Open]: "Open",
    [CohortStatus.InProgress]: "In progress",
    [CohortStatus.Completed]: "Completed",
    [CohortStatus.Cancelled]: "Cancelled",
  };

  async function handleChangeStatus(cohort: CohortListItemDto, status: CohortStatus) {
    if (status === CohortStatus.Cancelled) {
      setConfirmAction({ type: "cancel", cohort });
      return;
    }
    try {
      await updateStatusMutation.mutateAsync({ id: cohort.id, status });
      toast.success(`${cohort.name} marked as ${statusLabels[status]}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update batch status.");
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "cancel") {
        await updateStatusMutation.mutateAsync({
          id: confirmAction.cohort.id,
          status: CohortStatus.Cancelled,
        });
        toast.success(`${confirmAction.cohort.name} cancelled.`);
      } else {
        await deleteCohortMutation.mutateAsync(confirmAction.cohort.id);
        toast.success(`${confirmAction.cohort.name} deleted.`);
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "batches", label: `Student Batches (${summary?.totalBatches ?? totalCount})` },
    { key: "roster", label: `Student Roster (${summary?.totalStudents ?? 0})` },
    { key: "mentors", label: `Faculty Mentors (${summary?.assignedFaculty ?? 0})` },
    { key: "tests", label: "Skill Tests (0)" },
  ];

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* 1. Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              Student Batches
            </h1>
            <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
              College Portal
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and manage academic batches, assign students, faculty and courses.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="h-10 gap-2 self-start rounded-md bg-brand px-4.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-brand-hover cursor-pointer sm:self-auto"
        >
          <Plus className="size-4" />
          <span>Create a Batch</span>
        </Button>
      </div>

      {/* 2. Pure Underline Tabs */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-border">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap border-b-2 -mb-px px-1 py-2.5 text-sm transition-colors cursor-pointer ${isActive
                ? "border-brand font-semibold text-brand"
                : "border-transparent font-medium text-muted-foreground hover:border-border hover:text-foreground"
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3. 4 KPI Stat Cards (Contests-style) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-[18px] border border-brand/25 bg-gradient-to-br from-brand-tint via-muted/30 to-white p-5 shadow-[0px_4px_16px_0px_rgba(51,70,201,0.08)] dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand">
              Total Batches
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-brand text-white shadow-xs">
              <FileText className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {isLoading ? <Skeleton className="h-7 w-12" /> : (summary?.totalBatches ?? 0)}
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Active &amp; upcoming cohorts</p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-purple-200 bg-gradient-to-br from-purple-50 via-purple-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(109,40,217,0.08)] dark:border-purple-900/50 dark:from-purple-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-700 dark:text-purple-400">
              Total Students
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-purple-600 text-white shadow-xs">
              <Users className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {isLoading ? <Skeleton className="h-7 w-12" /> : (summary?.totalStudents ?? 0)}
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Enrolled across batches</p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-amber-200 bg-gradient-to-br from-amber-50 via-amber-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(245,158,11,0.08)] dark:border-amber-900/50 dark:from-amber-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Assigned Faculty
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-amber-500 text-white shadow-xs">
              <UserCheck className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {isLoading ? <Skeleton className="h-7 w-12" /> : (summary?.assignedFaculty ?? 0)}
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Lead mentors &amp; instructors</p>
        </div>

        <div className="flex flex-col justify-between rounded-[18px] border border-emerald-200 bg-gradient-to-br from-emerald-50 via-emerald-50/40 to-white p-5 shadow-[0px_4px_16px_0px_rgba(16,185,129,0.08)] dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-card dark:to-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Active Semesters
            </span>
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-emerald-500 text-white shadow-xs">
              <BookOpen className="size-4" />
            </div>
          </div>
          <div className="mt-3 flex min-h-[38px] items-center gap-2.5">
            <div className="text-2xl font-bold tabular-nums text-foreground">
              {isLoading ? <Skeleton className="h-7 w-12" /> : (summary?.activeSemesters ?? 0)}
            </div>
          </div>
          <p className="mt-1.5 text-xs text-emerald-700/80 dark:text-emerald-400/80">
            Academic terms running
          </p>
        </div>
      </div>

      {/* 4. Tab Content */}
      {activeTab === "overview" ? (
        <BatchesOverviewTab
          summary={summary}
          recentBatches={items}
          isLoading={isLoading}
          onCreateBatch={() => setIsCreateOpen(true)}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      ) : activeTab === "roster" ? (
        <StudentRosterTab onCreateBatch={() => setIsCreateOpen(true)} />
      ) : activeTab === "mentors" ? (
        <FacultyMentorsTab onCreateBatch={() => setIsCreateOpen(true)} />
      ) : activeTab === "tests" ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-border bg-card py-16 text-center">
          <FileText className="size-8 text-muted-foreground" />
          <p className="text-sm font-semibold text-foreground">No skill tests scheduled</p>
          <p className="text-xs text-muted-foreground">
            Batch skill tests and assessments will appear here once configured.
          </p>
        </div>
      ) : (
        <BatchesDataTable
          items={items}
          totalCount={totalCount}
          isLoading={isLoading}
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
          onCreateBatch={() => setIsCreateOpen(true)}
          onAddStudent={(item) => setAddStudentTarget(item)}
          onAddMentor={(item) => setInviteMentorTarget(item)}
          onEditBatch={(item) => setEditingCohort(item)}
          onChangeStatus={handleChangeStatus}
          onDeleteBatch={(item) => setConfirmAction({ type: "delete", cohort: item })}
        />
      )}

      {/* Modals */}
      <CohortFormModal
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onSuccess={() => refetch()}
      />

      {editingCohort && (
        <CohortFormModal
          open={Boolean(editingCohort)}
          onOpenChange={(o) => !o && setEditingCohort(null)}
          cohort={editingCohort}
          onSuccess={() => {
            setEditingCohort(null);
            refetch();
          }}
        />
      )}

      {addStudentTarget && (
        <AddCohortStudentsModal
          open={Boolean(addStudentTarget)}
          onOpenChange={(o) => !o && setAddStudentTarget(null)}
          cohortId={addStudentTarget.id}
          cohortName={addStudentTarget.name}
        />
      )}

      {inviteMentorTarget && (
        <InviteMentorsModal
          open={Boolean(inviteMentorTarget)}
          onOpenChange={(o) => !o && setInviteMentorTarget(null)}
          cohortId={inviteMentorTarget.id}
          cohortName={inviteMentorTarget.name}
          onSuccess={() => refetch()}
          onViewBatch={() => router.push(instituteBatchDetailPath(inviteMentorTarget.id))}
        />
      )}

      {confirmAction && (
        <ConfirmDialog
          open={Boolean(confirmAction)}
          onOpenChange={(o) => !o && setConfirmAction(null)}
          variant={confirmAction.type === "delete" ? "danger" : "warning"}
          title={
            confirmAction.type === "delete"
              ? `Delete "${confirmAction.cohort.name}"?`
              : `Cancel "${confirmAction.cohort.name}"?`
          }
          description={
            confirmAction.type === "delete"
              ? "This will permanently remove this empty batch from your list."
              : "Cancelled batches become read-only and stop accepting enrollments, while preserving student history."
          }
          confirmText={confirmAction.type === "delete" ? "Delete Batch" : "Cancel Batch"}
          loading={updateStatusMutation.isPending || deleteCohortMutation.isPending}
          closeOnConfirm
          onConfirm={handleConfirmAction}
        />
      )}
    </div>
  );
}
