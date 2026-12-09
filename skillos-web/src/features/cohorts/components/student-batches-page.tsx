"use client";

import { useEffect, useState } from "react";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import {
  BookOpen,
  FileText,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CohortListItemDto, CohortStatus } from "@/services/cohorts-api";
import { useCohorts } from "../data/queries";
import { BatchesDataTable } from "./batches-data-table";
import { CohortFormModal } from "./cohort-form-modal";
import { AddCohortStudentsModal } from "./add-cohort-students-modal";

type TabKey = "overview" | "batches" | "roster" | "mentors" | "tests";

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function StudentBatchesPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("batches");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCohort, setEditingCohort] = useState<CohortListItemDto | null>(null);
  const [addStudentTarget, setAddStudentTarget] = useState<CohortListItemDto | null>(null);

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
  const mentorsFilter = columnFilters.find((f) => f.id === "mentors")?.value;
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
    mentor: typeof mentorsFilter === "string" && mentorsFilter.trim() ? mentorsFilter.trim() : undefined,
    course: typeof coursesFilter === "string" && coursesFilter.trim() ? coursesFilter.trim() : undefined,
    createdFrom: createdAtFilter?.from ? formatLocalDate(createdAtFilter.from) : undefined,
    createdTo: createdAtFilter?.to ? formatLocalDate(createdAtFilter.to) : undefined,
  });

  const summary = data?.summary;
  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;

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

      {/* 4. Batches DataTable */}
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
        onEditBatch={(item) => setEditingCohort(item)}
      />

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
    </div>
  );
}
