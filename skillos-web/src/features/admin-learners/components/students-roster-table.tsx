"use client";

import { useMemo } from "react";
import type { ColumnFiltersState, OnChangeFn, PaginationState } from "@tanstack/react-table";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Users,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
  type ColumnFilterOption,
} from "@/components/ui/data-table";
import type {
  AdminLearnerTableRowDto,
  AdminUniversityOptionDto,
} from "@/services/admin-learners-api";
import { formatDisplayDate } from "@/lib/date-format";

interface Props {
  students: AdminLearnerTableRowDto[];
  totalCount: number;
  universities?: AdminUniversityOptionDto[];
  isLoading: boolean;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  globalFilter: string;
  onGlobalFilterChange: OnChangeFn<string>;
  columnFilters: ColumnFiltersState;
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>;
  onOpenInviteModal?: () => void;
}

export function StudentsRosterTable({
  students,
  totalCount,
  universities = [],
  isLoading,
  pagination,
  onPaginationChange,
  globalFilter,
  onGlobalFilterChange,
  columnFilters,
  onColumnFiltersChange,
  onOpenInviteModal,
}: Props) {
  const columns = useMemo<ColumnDef<AdminLearnerTableRowDto>[]>(
    () => [
      {
        id: "student",
        // Global search checks this accessor so searching name, email, or roll number works seamlessly
        accessorFn: (row) => `${row.fullName} ${row.email} ${row.rollNumber || ""}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Student" />
        ),
        enableColumnFilter: true,
        cell: ({ row }) => {
          const student = row.original;
          const initial = (student.fullName || student.email).charAt(0).toUpperCase();
          const isEnrolled = student.status.toLowerCase() === "enrolled";

          return (
            <div className="flex items-center gap-3 py-1">
              <Avatar className="size-9 shrink-0 after:hidden">
                {student.profileImageUrl && (
                  <AvatarImage
                    src={student.profileImageUrl}
                    alt={student.fullName || student.email}
                    className="object-cover"
                  />
                )}
                <AvatarFallback
                  className={cn(
                    "text-xs font-bold",
                    isEnrolled
                      ? "bg-brand/10 text-brand"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {initial}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-foreground group-hover:text-brand transition-colors">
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
        id: "universityName",
        accessorKey: "universityName",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="University Name" />
        ),
        enableColumnFilter: true,
        cell: ({ row }) => {
          const universityName = row.original.universityName;
          return (
            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                universityName
                  ? "border-brand/20 bg-brand-soft/60 text-brand"
                  : "border-border/70 bg-muted/50 text-muted-foreground",
              )}
            >
              <Building2 className="size-3.5 shrink-0" />
              <span className="truncate">{universityName || "Public / Independent"}</span>
            </div>
          );
        },
        filterFn: (row, _id, filterValue) => {
          if (!filterValue || filterValue === "__all__") return true;
          return row.original.universityId === filterValue;
        },
      },
      {
        id: "rollNumber",
        accessorKey: "rollNumber",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Roll Number" />
        ),
        enableColumnFilter: true,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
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
              <span className="inline-flex items-center gap-1 rounded-full bg-status-success-soft px-2.5 py-0.5 text-xs font-semibold text-status-success border border-status-success/20">
                <CheckCircle2 className="size-3" />
                <span>Enrolled</span>
              </span>
            );
          }
          if (isInvited) {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-status-warning-soft px-2.5 py-0.5 text-xs font-semibold text-status-warning border border-status-warning/20">
                <Clock className="size-3" />
                <span>Invited</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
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
        enableColumnFilter: true,
        cell: ({ row }) => {
          const student = row.original;
          const isEnrolled = student.status.toLowerCase() === "enrolled";
          return (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
              <Calendar className="size-3.5 text-muted-foreground" />
              <span>
                {isEnrolled
                  ? formatDisplayDate(student.activatedAt || student.createdAt, "-")
                  : formatDisplayDate(student.createdAt, "-")}
              </span>
            </div>
          );
        },
      },
    ],
    []
  );

  // Column filter configuration for all columns
  const columnFilterConfig: Record<string, ColumnFilterConfig> = useMemo(() => {
    const universityOptions: ColumnFilterOption[] = universities.map((u) => ({
      label: u.name,
      value: u.id,
    }));

    return {
      student: {
        type: "text",
        placeholder: "Filter name or email...",
      },
      universityName: {
        type: "select",
        options: universityOptions,
        placeholder: "All Institutes",
      },
      rollNumber: {
        type: "text",
        placeholder: "Filter roll no...",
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
      date: {
        type: "dateRange",
        placeholder: "Select date range",
      },
    };
  }, [universities]);

  const tableHeader = (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Users className="size-4" />
        </div>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-foreground">
            Enrolled &amp; Invited Students
          </h2>
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand tabular-nums">
            {totalCount} total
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
      exportFilename="admin-students.csv"
      className="rounded-2xl border-border shadow-xs [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_thead_tr:first-child_th]:!h-11 [&_thead_tr:first-child_th]:!text-[11px] [&_thead_tr:first-child_th]:!font-semibold [&_thead_tr:first-child_th]:!uppercase [&_thead_tr:first-child_th]:!tracking-wider [&_thead_tr:first-child_th]:!text-muted-foreground [&_thead_tr:nth-child(2)_th]:!bg-muted/25 [&_thead_tr:nth-child(2)_th]:!py-2 [&_thead_tr:nth-child(2)_input]:!h-8 [&_thead_tr:nth-child(2)_input]:!rounded-md [&_thead_tr:nth-child(2)_input]:!text-xs [&_thead_tr:nth-child(2)_button]:!h-8 [&_thead_tr:nth-child(2)_button]:!rounded-md [&_thead_tr:nth-child(2)_button]:!text-xs [&_thead_tr:nth-child(2)_[role=combobox]]:!h-8 [&_thead_tr:nth-child(2)_[role=combobox]]:!rounded-md [&_thead_tr:nth-child(2)_[role=combobox]]:!text-xs"
      headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
      emptyStateEntityName="students"
      emptyStateHeading="No students found"
      emptyStateDescription="No students match the criteria or no invitations have been accepted yet."
      emptyStateActionLabel="Invite Students"
      onEmptyStateAction={onOpenInviteModal}
    />
  );
}
