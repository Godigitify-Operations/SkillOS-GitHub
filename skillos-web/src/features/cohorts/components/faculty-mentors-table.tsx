"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { ColumnFiltersState, OnChangeFn, PaginationState } from "@tanstack/react-table";
import {
  Calendar,
  GraduationCap,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
  type ColumnFilterOption,
} from "@/components/ui/data-table";
import { instituteBatchDetailPath } from "@/lib/routes";
import type { BatchOptionDto } from "@/services/institute-students-api";
import type { InstituteMentorRowDto } from "@/services/cohorts-api";
import { formatDisplayDate } from "@/lib/date-format";
import { InviteStatusPill } from "@/components/shared/invite-status-pill";

interface Props {
  mentors: InstituteMentorRowDto[];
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

export function FacultyMentorsTable({
  mentors,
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
  const columns = useMemo<ColumnDef<InstituteMentorRowDto>[]>(
    () => [
      {
        id: "mentor",
        accessorFn: (row) => `${row.fullName} ${row.email}`,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Mentor" />,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-[13.5px] font-semibold text-foreground">
                  {item.fullName}
                </span>
                {item.isLead && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                    <ShieldCheck className="size-3" />
                    Lead
                  </span>
                )}
              </div>
              {item.email && (
                <div className="truncate text-xs text-muted-foreground">{item.email}</div>
              )}
            </div>
          );
        },
      },
      {
        id: "title",
        accessorFn: (row) => row.title,
        enableColumnFilter: false,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Role / Title" />,
        cell: ({ row }) => (
          <span className="text-xs sm:text-sm text-foreground/80">{row.original.title || "—"}</span>
        ),
      },
      {
        id: "cohortName",
        accessorFn: (row) => row.cohortName,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Batch / Cohort" />,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <Link
              href={instituteBatchDetailPath(item.cohortId)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand hover:underline"
            >
              <GraduationCap className="size-3.5 shrink-0" />
              <span className="truncate">{item.cohortName}</span>
            </Link>
          );
        },
      },
      {
        id: "status",
        accessorFn: (row) => row.status,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <InviteStatusPill status={row.original.status} />,
      },
      {
        id: "date",
        accessorFn: (row) => row.date,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Assigned / Invited" />,
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs sm:text-sm tabular-nums text-muted-foreground">
            <Calendar className="size-3.5" />
            <span>{formatDisplayDate(row.original.date)}</span>
          </span>
        ),
      },
    ],
    [],
  );

  const columnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(() => {
    const batchOptions: ColumnFilterOption[] = batches
      .filter((b) => Boolean(b.id))
      .map((b) => ({
        label: b.name,
        value: b.id!,
      }));

    return {
      mentor: {
        type: "text",
        placeholder: "Filter mentor...",
      },
      cohortName: {
        type: "select",
        options: batchOptions,
        placeholder: "All Batches",
      },
      status: {
        type: "select",
        options: [
          { label: "Assigned", value: "Assigned" },
          { label: "Pending", value: "Pending" },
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
          <UserCheck className="size-4" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold text-foreground">
            Faculty Mentors
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-muted dark:text-slate-300">
            {totalCount} {totalCount === 1 ? "mentor" : "mentors"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <DataTable
      columns={columns}
      data={mentors}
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
      searchPlaceholder="Search mentor by name, email, role, or batch..."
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
      exportFilename="faculty-mentors.csv"
      className="rounded-[18px] border-border shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)] [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_thead_tr:first-child_th]:!h-11 [&_thead_tr:first-child_th]:!text-[11px] [&_thead_tr:first-child_th]:!font-semibold [&_thead_tr:first-child_th]:!uppercase [&_thead_tr:first-child_th]:!tracking-wider [&_thead_tr:first-child_th]:!text-muted-foreground [&_thead_tr:nth-child(2)_th]:!bg-muted/25 [&_thead_tr:nth-child(2)_th]:!py-2 [&_thead_tr:nth-child(2)_input]:!h-8 [&_thead_tr:nth-child(2)_input]:!rounded-lg [&_thead_tr:nth-child(2)_input]:!text-xs [&_thead_tr:nth-child(2)_button]:!h-8 [&_thead_tr:nth-child(2)_button]:!rounded-lg [&_thead_tr:nth-child(2)_button]:!text-xs [&_thead_tr:nth-child(2)_[role=combobox]]:!h-8 [&_thead_tr:nth-child(2)_[role=combobox]]:!rounded-lg [&_thead_tr:nth-child(2)_[role=combobox]]:!text-xs"
      headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
      emptyStateEntityName="mentors"
      emptyStateHeading="No faculty mentors yet"
      emptyStateDescription="No assigned mentors or pending mentor invitations match your filters. Invite mentors from any active batch to see them here."
      emptyStateActionLabel={onCreateBatch ? "Create a Batch" : undefined}
      onEmptyStateAction={onCreateBatch}
      renderMobileItem={(item) => (
        <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-brand/40">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{item.fullName}</p>
              {item.email && (
                <p className="truncate text-xs text-muted-foreground">{item.email}</p>
              )}
            </div>
            <InviteStatusPill status={item.status} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span>{item.title || "Faculty Mentor"}</span>
            <Link
              href={instituteBatchDetailPath(item.cohortId)}
              className="font-semibold text-brand hover:underline"
            >
              {item.cohortName} →
            </Link>
          </div>
        </div>
      )}
    />
  );
}
