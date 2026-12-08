"use client";

import { useMemo } from "react";
import type { ColumnFiltersState, OnChangeFn, PaginationState } from "@tanstack/react-table";
import {
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
  type ColumnFilterOption,
} from "@/components/ui/data-table";
import type { InstituteStudentTableRowDto } from "@/services/institute-students-api";

interface CohortSummary {
  name: string;
  code?: string;
  studentCount?: number;
}

interface Props {
  students: InstituteStudentTableRowDto[];
  totalCount: number;
  cohorts?: CohortSummary[];
  isLoading: boolean;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  globalFilter: string;
  onGlobalFilterChange: OnChangeFn<string>;
  columnFilters: ColumnFiltersState;
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>;
  onOpenInviteModal?: () => void;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function StudentsRosterTable({
  students,
  totalCount,
  cohorts = [],
  isLoading,
  pagination,
  onPaginationChange,
  globalFilter,
  onGlobalFilterChange,
  columnFilters,
  onColumnFiltersChange,
  onOpenInviteModal,
}: Props) {
  const columns = useMemo<ColumnDef<InstituteStudentTableRowDto>[]>(
    () => [
      {
        id: "student",
        // Global search checks this accessor so searching name, email, or roll number works seamlessly
        accessorFn: (row) => `${row.fullName} ${row.email} ${row.rollNumber || ""}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Student" />
        ),
        enableColumnFilter: false,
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
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {initial}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-slate-900 group-hover:text-brand transition-colors">
                  {student.fullName}
                </span>
                <span className="text-xs text-muted-foreground font-normal truncate">
                  {student.email}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        id: "cohortName",
        accessorKey: "cohortName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Cohort / Batch" />
        ),
        enableColumnFilter: true,
        cell: ({ row }) => {
          const cohort = row.original.cohortName;
          return (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100/80 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200/60">
              <GraduationCap className="size-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{cohort || "General Pool"}</span>
            </div>
          );
        },
        filterFn: (row, id, filterValue) => {
          if (!filterValue || filterValue === "__all__") return true;
          const val = (row.getValue(id) as string) || "General Pool";
          return val.toLowerCase() === String(filterValue).toLowerCase();
        },
      },
      {
        id: "rollNumber",
        accessorKey: "rollNumber",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Roll Number" />
        ),
        enableColumnFilter: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-slate-600">
            {row.original.rollNumber || "-"}
          </span>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        enableColumnFilter: true,
        cell: ({ row }) => {
          const status = row.original.status;
          const isEnrolled = status.toLowerCase() === "enrolled";
          const isInvited = status.toLowerCase() === "invited";

          if (isEnrolled) {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200/80">
                <CheckCircle2 className="size-3" />
                <span>Enrolled</span>
              </span>
            );
          }
          if (isInvited) {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200/80">
                <Clock className="size-3" />
                <span>Invited</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              <span>{status}</span>
            </span>
          );
        },
        filterFn: (row, id, filterValue) => {
          if (!filterValue || (Array.isArray(filterValue) && filterValue.length === 0)) {
            return true;
          }
          const val = String(row.getValue(id) ?? "").toLowerCase();
          if (Array.isArray(filterValue)) {
            return filterValue.some((f) => String(f).toLowerCase() === val);
          }
          return val === String(filterValue).toLowerCase();
        },
      },
      {
        id: "date",
        accessorFn: (row) => row.activatedAt || row.createdAt,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Date" />
        ),
        enableColumnFilter: false,
        cell: ({ row }) => {
          const student = row.original;
          const isEnrolled = student.status.toLowerCase() === "enrolled";
          return (
            <div className="flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap">
              <Calendar className="size-3.5 text-slate-400" />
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

  // Column filter configuration: Only for categorical dropdowns (Cohort and Status)
  const columnFilterConfig: Record<string, ColumnFilterConfig> = useMemo(() => {
    const cohortOptions: ColumnFilterOption[] = cohorts.map((c) => ({
      label: c.name,
      value: c.name,
    }));

    return {
      cohortName: {
        type: "select",
        options: cohortOptions,
        placeholder: "All Cohorts",
      },
      status: {
        type: "multiSelect",
        options: [
          { label: "Enrolled", value: "Enrolled" },
          { label: "Invited", value: "Invited" },
          { label: "Expired", value: "Expired" },
        ],
        placeholder: "All Statuses",
      },
    };
  }, [cohorts]);

  const tableHeader = (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Users className="size-4" />
        </div>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Enrolled &amp; Invited Students
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {totalCount} total
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs">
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
        searchPlaceholder="Search student by name, email, or roll number..."
        searchClassName="h-9 w-[280px] sm:w-[360px] lg:w-[440px]"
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
        exportFilename="institute-students.csv"
        emptyStateEntityName="students"
        emptyStateHeading="No students found"
        emptyStateDescription="No students match the criteria or no invitations have been accepted yet."
        emptyStateActionLabel="Invite Students"
        onEmptyStateAction={onOpenInviteModal}
      />
    </div>
  );
}
