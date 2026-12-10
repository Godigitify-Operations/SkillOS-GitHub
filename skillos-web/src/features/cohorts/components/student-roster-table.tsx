"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { ColumnFiltersState, OnChangeFn, PaginationState } from "@tanstack/react-table";
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Users,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
  type ColumnFilterOption,
} from "@/components/ui/data-table";
import { instituteBatchDetailPath } from "@/lib/routes";
import type {
  BatchOptionDto,
  InstituteStudentTableRowDto,
} from "@/services/institute-students-api";

interface Props {
  students: InstituteStudentTableRowDto[];
  totalCount: number;
  batches?: BatchOptionDto[];
  isLoading: boolean;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  globalFilter: string;
  onGlobalFilterChange: OnChangeFn<string>;
  columnFilters: ColumnFiltersState;
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>;
  onCreateBatch?: () => void;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr.slice(0, 10);
  }
}

function StudentStatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  if (normalized === "enrolled") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
        <CheckCircle2 className="size-3" />
        <span>Enrolled</span>
      </span>
    );
  }

  if (normalized === "invited") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-400">
        <Clock className="size-3" />
        <span>Invited</span>
      </span>
    );
  }

  if (normalized === "expired") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400">
        <XCircle className="size-3" />
        <span>Expired</span>
      </span>
    );
  }

  if (normalized === "revoked") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:border-border dark:bg-muted dark:text-muted-foreground">
        <Ban className="size-3" />
        <span>Revoked</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-muted dark:text-muted-foreground">
      <span>{status}</span>
    </span>
  );
}

export function StudentRosterTable({
  students,
  totalCount,
  batches = [],
  isLoading,
  pagination,
  onPaginationChange,
  globalFilter,
  onGlobalFilterChange,
  columnFilters,
  onColumnFiltersChange,
  onCreateBatch,
}: Props) {
  const columns = useMemo<ColumnDef<InstituteStudentTableRowDto>[]>(
    () => [
      {
        id: "student",
        accessorFn: (row) => `${row.fullName} ${row.email} ${row.rollNumber || ""}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Student" />
        ),
        cell: ({ row }) => {
          const student = row.original;
          const initial = (student.fullName || student.email).charAt(0).toUpperCase();
          const isEnrolled = student.status.toLowerCase() === "enrolled";

          return (
            <div className="flex items-center gap-3 py-1">
              <div
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  isEnrolled
                    ? "bg-brand/10 text-brand"
                    : "bg-slate-100 text-slate-600 dark:bg-muted dark:text-muted-foreground"
                )}
              >
                {initial}
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[13.5px] font-semibold text-foreground">
                  {student.fullName}
                </span>
                <span className="truncate text-xs font-normal text-muted-foreground">
                  {student.email}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        id: "rollNumber",
        accessorKey: "rollNumber",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Roll Number" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.rollNumber || "—"}
          </span>
        ),
      },
      {
        id: "cohortName",
        accessorKey: "cohortName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Batch / Cohort" />
        ),
        enableColumnFilter: true,
        cell: ({ row }) => {
          const { cohortId, cohortName } = row.original;
          const label = cohortName || "General Pool";

          if (cohortId) {
            return (
              <Link
                href={instituteBatchDetailPath(cohortId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand/20 bg-brand-tint/60 px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand-tint"
              >
                <GraduationCap className="size-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            );
          }

          return (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <GraduationCap className="size-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </span>
          );
        },
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        enableColumnFilter: true,
        cell: ({ row }) => <StudentStatusBadge status={row.original.status} />,
      },
      {
        id: "date",
        accessorFn: (row) => row.activatedAt || row.createdAt,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Joined / Invited" />
        ),
        cell: ({ row }) => {
          const student = row.original;
          const isEnrolled = student.status.toLowerCase() === "enrolled";
          return (
            <div className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
              <Calendar className="size-3.5 shrink-0" />
              <span>
                {isEnrolled
                  ? formatDate(student.activatedAt || student.createdAt)
                  : formatDate(student.createdAt)}
              </span>
            </div>
          );
        },
      },
    ],
    []
  );

  const columnFilterConfig: Record<string, ColumnFilterConfig> = useMemo(() => {
    const batchOptions: ColumnFilterOption[] = batches.map((b) => ({
      label: b.name,
      value: b.id ? `id:${b.id}` : `name:${b.name}`,
    }));

    return {
      student: {
        type: "text",
        placeholder: "Filter name or email...",
      },
      rollNumber: {
        type: "text",
        placeholder: "Filter roll no...",
      },
      cohortName: {
        type: "select",
        options: batchOptions,
        placeholder: "All Batches",
      },
      status: {
        type: "select",
        options: [
          { label: "Enrolled", value: "Enrolled" },
          { label: "Invited", value: "Invited" },
          { label: "Expired", value: "Expired" },
          { label: "Revoked", value: "Revoked" },
        ],
        placeholder: "All Status",
      },
      date: {
        type: "date",
      },
    };
  }, [batches]);

  const tableHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Users className="size-4" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold text-foreground">
            Student Roster
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-muted dark:text-slate-300">
            {totalCount} {totalCount === 1 ? "student" : "students"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <DataTable
      columns={columns}
      data={students}
      isLoading={isLoading}
      manualPagination={true}
      manualFiltering={true}
      rowCount={totalCount}
      pageCount={Math.max(1, Math.ceil(totalCount / pagination.pageSize))}
      state={{ pagination, globalFilter, columnFilters }}
      onPaginationChange={onPaginationChange}
      onGlobalFilterChange={onGlobalFilterChange}
      onColumnFiltersChange={onColumnFiltersChange}
      header={tableHeader}
      searchPlaceholder="Search student by name, email, roll number, or batch..."
      searchClassName="h-9 w-[280px] sm:w-[360px] lg:w-[440px] rounded-lg bg-background text-xs sm:text-sm"
      enableColumnFilters={true}
      initialShowColumnFilters={true}
      columnFilterConfig={columnFilterConfig}
      showToolbar={true}
      showToolbarSearch={true}
      showPagination={true}
      pageSize={pagination.pageSize}
      pageSizeOptions={[10, 20, 50, 100]}
      showPageSizeSelect={true}
      enableDensity={true}
      defaultDensity="comfortable"
      enableExport={true}
      exportFilename="student-roster.csv"
      className="rounded-[18px] border-border shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)] [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_thead_tr:first-child_th]:!h-11 [&_thead_tr:first-child_th]:!text-[11px] [&_thead_tr:first-child_th]:!font-semibold [&_thead_tr:first-child_th]:!uppercase [&_thead_tr:first-child_th]:!tracking-wider [&_thead_tr:first-child_th]:!text-muted-foreground [&_thead_tr:nth-child(2)_th]:!bg-muted/25 [&_thead_tr:nth-child(2)_th]:!py-2 [&_thead_tr:nth-child(2)_input]:!h-8 [&_thead_tr:nth-child(2)_input]:!rounded-lg [&_thead_tr:nth-child(2)_input]:!text-xs [&_thead_tr:nth-child(2)_button]:!h-8 [&_thead_tr:nth-child(2)_button]:!rounded-lg [&_thead_tr:nth-child(2)_button]:!text-xs [&_thead_tr:nth-child(2)_[role=combobox]]:!h-8 [&_thead_tr:nth-child(2)_[role=combobox]]:!rounded-lg [&_thead_tr:nth-child(2)_[role=combobox]]:!text-xs"
      headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
      emptyStateEntityName="students"
      emptyStateHeading="No students in roster"
      emptyStateDescription="No enrolled or invited students match your filters yet. Create a batch and invite students to populate the roster."
      emptyStateActionLabel={onCreateBatch ? "Create a Batch" : undefined}
      onEmptyStateAction={onCreateBatch}
      renderMobileItem={(student) => (
        <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-brand/40">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {student.fullName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {student.email}
              </p>
            </div>
            <StudentStatusBadge status={student.status} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span>
              {student.rollNumber ? `Roll: ${student.rollNumber}` : "No roll number"}
            </span>
            {student.cohortId ? (
              <Link
                href={instituteBatchDetailPath(student.cohortId)}
                className="font-semibold text-brand hover:underline"
              >
                {student.cohortName || "View Batch"} →
              </Link>
            ) : (
              <span>{student.cohortName || "General Pool"}</span>
            )}
          </div>
        </div>
      )}
    />
  );
}
