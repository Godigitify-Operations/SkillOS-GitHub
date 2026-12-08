"use client";

import { useMemo } from "react";
import type { ColumnFiltersState, OnChangeFn, PaginationState } from "@tanstack/react-table";
import Link from "next/link";
import {
  BookOpen,
  MoreHorizontal,
  Users,
} from "lucide-react";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
} from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { instituteBatchDetailPath, INSTITUTE_COURSES_PATH } from "@/lib/routes";
import {
  CohortStatus,
  CohortType,
  type CohortListItemDto,
} from "@/services/cohorts-api";
import { useCohortLookups } from "../data/queries";
import { CohortStatusBadge } from "./cohort-badges";

interface Props {
  items: CohortListItemDto[];
  totalCount: number;
  isLoading: boolean;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  globalFilter: string;
  onGlobalFilterChange: OnChangeFn<string>;
  columnFilters: ColumnFiltersState;
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>;
  onCreateBatch: () => void;
  onAddStudent: (item: CohortListItemDto) => void;
  onEditBatch: (item: CohortListItemDto) => void;
}

function formatShortDate(iso: string): string {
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

export function BatchesDataTable({
  items,
  totalCount,
  isLoading,
  pagination,
  onPaginationChange,
  globalFilter,
  onGlobalFilterChange,
  columnFilters,
  onColumnFiltersChange,
  onCreateBatch,
  onAddStudent,
  onEditBatch,
}: Props) {
  const { data: lookups } = useCohortLookups();
  const columns = useMemo<ColumnDef<CohortListItemDto>[]>(
    () => [
      {
        id: "name",
        accessorFn: (row) => `${row.name} ${row.programmeName ?? ""} ${row.courseName ?? ""}`,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Batch Name" />,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <Link
              href={instituteBatchDetailPath(item.id)}
              className="font-semibold text-slate-900 hover:text-brand inline-flex items-center gap-2.5"
            >
              <Users className="size-4 text-brand shrink-0" />
              <span>{item.name}</span>
            </Link>
          );
        },
      },
      {
        id: "program",
        accessorFn: (row) =>
          row.cohortType === CohortType.University
            ? (row.programmeName || row.universityName || "—")
            : (row.courseName || "—"),
        header: ({ column }) => <DataTableColumnHeader column={column} title="Program" />,
        cell: ({ getValue }) => (
          <span className="text-xs sm:text-sm text-slate-700">{String(getValue() ?? "—")}</span>
        ),
      },
      {
        id: "semester",
        accessorFn: (row) => (row.currentSemester ? `Sem ${row.currentSemester}` : "—"),
        header: ({ column }) => <DataTableColumnHeader column={column} title="Semester" />,
        cell: ({ row }) =>
          row.original.currentSemester ? (
            <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-brand">
              Sem {row.original.currentSemester}
            </span>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          ),
      },
      {
        id: "students",
        accessorFn: (row) => row.enrolledCount,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Students" />,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const item = row.original;
          return item.enrolledCount === 0 ? (
            <button
              type="button"
              onClick={() => onAddStudent(item)}
              className="text-xs sm:text-sm font-semibold text-brand underline underline-offset-2 hover:text-brand/80 cursor-pointer"
            >
              +Add Student
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAddStudent(item)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-800 hover:text-brand cursor-pointer"
            >
              <Users className="size-3.5 text-slate-500" />
              <span>{item.enrolledCount}</span>
            </button>
          );
        },
      },
      {
        id: "mentors",
        accessorFn: (row) => row.leadInstructorName ?? "",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Faculty Mentors" />,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const item = row.original;
          return item.leadInstructorName ? (
            <span className="text-xs sm:text-sm text-slate-700">{item.leadInstructorName}</span>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          );
        },
      },
      {
        id: "courses",
        accessorFn: (row) => row.courseName ?? "",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Courses" />,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const item = row.original;
          return item.courseName ? (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700">
              <BookOpen className="size-3.5 text-slate-500" />
              <span>{item.courseName}</span>
            </span>
          ) : (
            <Link
              href={INSTITUTE_COURSES_PATH}
              className="text-xs sm:text-sm font-semibold text-brand underline underline-offset-2 hover:text-brand/80"
            >
              +Add Course
            </Link>
          );
        },
      },
      {
        id: "status",
        accessorFn: (row) => String(row.status),
        header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <CohortStatusBadge status={row.original.status} />,
      },
      {
        id: "createdAt",
        accessorFn: (row) => row.createdAt,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Created On" />,
        enableColumnFilter: false,
        cell: ({ row }) => (
          <span className="text-xs sm:text-sm text-slate-600 whitespace-nowrap">
            {formatShortDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => null,
        enableSorting: false,
        enableColumnFilter: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-slate-100 cursor-pointer">
                  <MoreHorizontal className="size-4 text-slate-600" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem render={<Link href={instituteBatchDetailPath(item.id)} />}>
                    View Details
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAddStudent(item)}>
                    + Add Student
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href={INSTITUTE_COURSES_PATH} />}>
                    + Add Course
                  </DropdownMenuItem>
                  {item.cohortType !== CohortType.Public && (
                    <DropdownMenuItem onClick={() => onEditBatch(item)}>
                      Edit Batch
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [onAddStudent, onEditBatch],
  );

  const columnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(() => {
    const seenIds = new Set<number>();
    const programOptions = (lookups?.universities ?? []).flatMap((u) =>
      u.programmes.reduce<{ label: string; value: string }[]>((acc, p) => {
        if (!seenIds.has(p.id)) {
          seenIds.add(p.id);
          acc.push({ label: p.name, value: String(p.id) });
        }
        return acc;
      }, []),
    );

    const semesterOptions = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => ({
      label: `Sem ${s}`,
      value: String(s),
    }));

    return {
      program: {
        type: "select",
        options: programOptions,
        placeholder: "All Programs",
      },
      semester: {
        type: "select",
        options: semesterOptions,
        placeholder: "All Semesters",
      },
      status: {
        type: "select",
        options: [
          { label: "Draft", value: String(CohortStatus.Draft) },
          { label: "Open", value: String(CohortStatus.Open) },
          { label: "In progress", value: String(CohortStatus.InProgress) },
          { label: "Completed", value: String(CohortStatus.Completed) },
          { label: "Cancelled", value: String(CohortStatus.Cancelled) },
        ],
        placeholder: "All Status",
      },
    };
  }, [items, lookups]);

  const tableHeader = (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Users className="size-4" />
        </div>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Academic Batches &amp; Cohorts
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
        data={items}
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
        searchPlaceholder="Search batches by name, program or semester..."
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
        exportFilename="student-batches.csv"
        emptyStateEntityName="batches"
        emptyStateHeading="No cohorts yet"
        emptyStateDescription="Create your first academic batch or cohort to start enrolling students and assigning courses."
        emptyStateActionLabel="Create a Batch"
        onEmptyStateAction={onCreateBatch}
      />
    </div>
  );
}
