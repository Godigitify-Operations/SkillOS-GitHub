"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import {
  AlertCircle,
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
import { getErrorMessage } from "@/services/errors";
import { useSession } from "@/lib/auth/use-session";
import { instituteBatchDetailPath } from "@/lib/routes";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useCohorts } from "../data/queries";
import { useDeleteCohort, useUpdateCohortStatus } from "../data/mutations";
import { useInstituteStudents } from "@/features/institute-students/data/queries";
import { localDayEndExclusiveIso, localDayStartIso } from "@/lib/date-range";
import { BatchesDataTable } from "./batches-data-table";
import { CohortFormModal } from "./cohort-form-modal";
import { AddCohortStudentsModal } from "./add-cohort-students-modal";
import { InviteMentorsModal } from "./invite-mentors-modal";
import { StudentRosterTab } from "./student-roster-tab";
import { FacultyMentorsTab } from "./faculty-mentors-tab";
import { BatchesOverviewTab } from "./batches-overview-tab";

type TabKey = "overview" | "batches" | "roster" | "mentors";

export function StudentBatchesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isBatchScopedInstructor } = useSession();
  const tabParam = searchParams.get("tab");
  const actionParam = searchParams.get("action");
  const urlTab: TabKey | null =
    tabParam === "overview" || tabParam === "batches" || tabParam === "roster" || tabParam === "mentors"
      ? tabParam
      : null;

  const [tabOverride, setTabOverride] = useState<{ forParam: string | null; tab: TabKey } | null>(null);
  const activeTab: TabKey =
    tabOverride && tabOverride.forParam === tabParam ? tabOverride.tab : (urlTab ?? "batches");
  const setActiveTab = (tab: TabKey) => setTabOverride({ forParam: tabParam, tab });

  const [createOverride, setCreateOverride] = useState<{ forAction: string | null; open: boolean } | null>(null);
  const isCreateOpen =
    !isBatchScopedInstructor &&
    (createOverride && createOverride.forAction === actionParam
      ? createOverride.open
      : actionParam === "new-batch");
  const setIsCreateOpen = (open: boolean) => setCreateOverride({ forAction: actionParam, open });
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
  const { data: rosterCountData } = useInstituteStudents({ page: 1, pageSize: 1 });

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });
  const [globalFilter, setGlobalFilter] = useState("");
  const debouncedSearch = useDebouncedValue(globalFilter.trim(), 300);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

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

  const { data, isLoading, isError, refetch } = useCohorts({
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

  const { data: overviewData, isLoading: isOverviewLoading } = useCohorts(
    {
      page: 1,
      pageSize: 5,
    },
    { enabled: activeTab === "overview" },
  );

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
      toast.error(getErrorMessage(err, "Failed to update batch status."));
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
      toast.error(getErrorMessage(err, "Action failed."));
    }
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "batches", label: `Student Batches (${summary?.totalBatches ?? totalCount})` },
    { key: "roster", label: `Student Roster (${rosterCountData?.totalCount ?? summary?.totalStudents ?? 0})` },
    { key: "mentors", label: `Faculty Mentors (${summary?.assignedFaculty ?? 0})` },
  ];

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* 1. Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[28px] font-extrabold tracking-tight text-foreground sm:text-4xl">
              Student Batches
            </h1>
            <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
              College Portal
            </span>
          </div>
          <p className="mt-1 text-base text-muted-foreground sm:text-[17px]">
            Create and manage academic batches, assign students, faculty and courses.
          </p>
        </div>
        {!isBatchScopedInstructor && (
          <Button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="h-11 gap-2 self-start rounded-lg bg-brand px-5 text-base font-semibold text-white shadow-xs transition-all hover:bg-brand-hover cursor-pointer sm:self-auto"
          >
            <Plus className="size-4" />
            <span>Create a Batch</span>
          </Button>
        )}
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
              className={`whitespace-nowrap border-b-2 -mb-px px-1 py-2.5 text-base transition-colors cursor-pointer ${isActive
                ? "border-brand font-semibold text-brand"
                : "border-transparent font-medium text-muted-foreground hover:border-border hover:text-foreground"
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3. KPI stat cards — Figma 1368:606: white card, 48px filled-circle icon, Bold 28 value, Regular 16 label */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Batches", value: summary?.totalBatches, icon: FileText, tone: "bg-brand" },
          { label: "Total Students", value: summary?.totalStudents, icon: Users, tone: "bg-purple-600" },
          { label: "Assigned Faculty", value: summary?.assignedFaculty, icon: UserCheck, tone: "bg-orange-500" },
          { label: "Active Semesters", value: summary?.activeSemesters, icon: BookOpen, tone: "bg-emerald-600" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
            <div className={`flex size-12 shrink-0 items-center justify-center rounded-full text-white ${tone}`}>
              <Icon className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[28px] leading-tight font-bold tabular-nums text-foreground">
                {isLoading ? <Skeleton className="h-8 w-12" /> : (value ?? 0)}
              </div>
              <p className="truncate text-base text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 4. Tab Content */}
      {activeTab === "overview" ? (
        <BatchesOverviewTab
          summary={overviewData?.summary ?? summary}
          recentBatches={overviewData?.items ?? []}
          isLoading={isOverviewLoading}
          onCreateBatch={isBatchScopedInstructor ? undefined : () => setIsCreateOpen(true)}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      ) : activeTab === "roster" ? (
        <StudentRosterTab onCreateBatch={isBatchScopedInstructor ? undefined : () => setIsCreateOpen(true)} />
      ) : activeTab === "mentors" ? (
        <FacultyMentorsTab onCreateBatch={isBatchScopedInstructor ? undefined : () => setIsCreateOpen(true)} />
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card py-14 text-center">
          <AlertCircle className="size-8 text-destructive" />
          <p className="text-sm font-semibold text-foreground">Failed to load student batches.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <BatchesDataTable
          items={items}
          totalCount={totalCount}
          isLoading={isLoading}
          onCreateBatch={isBatchScopedInstructor ? undefined : () => setIsCreateOpen(true)}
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
          onViewRoster={() => {
            setAddStudentTarget(null);
            setActiveTab("roster");
          }}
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
