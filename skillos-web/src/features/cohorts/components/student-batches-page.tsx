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

  const programFilter = columnFilters.find((f) => f.id === "program")?.value;
  const semesterFilter = columnFilters.find((f) => f.id === "semester")?.value;
  const statusFilter = columnFilters.find((f) => f.id === "status")?.value;

  const { data, isLoading, refetch } = useCohorts({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch || undefined,
    programmeId: typeof programFilter === "string" && programFilter !== "__all__" ? Number(programFilter) : undefined,
    semester: typeof semesterFilter === "string" && semesterFilter !== "__all__" ? Number(semesterFilter) : undefined,
    status: typeof statusFilter === "string" && statusFilter !== "__all__" ? (Number(statusFilter) as CohortStatus) : undefined,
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
    <div className="flex flex-col gap-6 p-4 sm:p-8 max-w-7xl mx-auto w-full">
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Student Batches
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Create and manage academic batches, assign students, faculty and courses.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand/90 cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Create a Batch</span>
        </Button>
      </div>

      {/* 2. Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap pb-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? "border-brand text-brand"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3. KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <FileText className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {isLoading ? <Skeleton className="h-7 w-10" /> : (summary?.totalBatches ?? 0)}
            </div>
            <div className="text-xs font-medium text-slate-500">Total Batches</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
            <Users className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {isLoading ? <Skeleton className="h-7 w-10" /> : (summary?.totalStudents ?? 0)}
            </div>
            <div className="text-xs font-medium text-slate-500">Total Students</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <UserCheck className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {isLoading ? <Skeleton className="h-7 w-10" /> : (summary?.assignedFaculty ?? 0)}
            </div>
            <div className="text-xs font-medium text-slate-500">Assigned Faculty</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
            <BookOpen className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {isLoading ? <Skeleton className="h-7 w-10" /> : (summary?.activeSemesters ?? 0)}
            </div>
            <div className="text-xs font-medium text-slate-500">Active Semesters</div>
          </div>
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
