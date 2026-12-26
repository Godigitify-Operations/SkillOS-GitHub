"use client";

import { useMemo } from "react";
import type {
  ColumnFiltersState,
  OnChangeFn,
  PaginationState,
} from "@tanstack/react-table";
import { BookOpen, RefreshCw, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
} from "@/components/ui/data-table";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { AdminMentorRowDto } from "@/services/admin-mentors-api";

interface AdminMentorsDataTableProps {
  items: AdminMentorRowDto[];
  totalCount: number;
  isLoading: boolean;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  globalFilter: string;
  onGlobalFilterChange: OnChangeFn<string>;
  columnFilters: ColumnFiltersState;
  onColumnFiltersChange: OnChangeFn<ColumnFiltersState>;
  onInviteMentor?: () => void;
  onResendInvite: (id: string) => void;
  isResending?: boolean;
  onRemoveMentor: (item: AdminMentorRowDto) => void;
}

const MAX_VISIBLE_COURSES = 2;

const STATUS_STYLES: Record<string, string> = {
  Active:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  Pending:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
  Inactive:
    "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300",
  Expired:
    "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-300",
  Revoked:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300",
};

function MentorStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-medium",
        STATUS_STYLES[status] ??
          "border-border bg-muted text-muted-foreground",
      )}
    >
      {status}
    </Badge>
  );
}

function AssignedCoursesCell({
  courses,
  mentorName,
}: {
  courses: AdminMentorRowDto["assignedCourses"];
  mentorName: string;
}) {
  if (courses.length === 0) {
    return <span className="text-xs text-muted-foreground">Unassigned</span>;
  }

  const visibleCourses = courses.slice(0, MAX_VISIBLE_COURSES);
  const hiddenCount = courses.length - visibleCourses.length;

  return (
    <div className="flex flex-wrap items-center gap-1.5 max-w-[420px]">
      {visibleCourses.map((course) => (
        <Badge
          key={course.id}
          variant="outline"
          title={course.title}
          className="max-w-[210px] truncate rounded-full bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground/90"
        >
          <span className="truncate">{course.title}</span>
        </Badge>
      ))}
      {hiddenCount > 0 && (
        <Popover>
          <PopoverTrigger
            render={
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-full border border-brand/25 bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand transition-colors hover:bg-brand/15 cursor-pointer"
              />
            }
          >
            <span>+{hiddenCount} more</span>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-80 p-3">
            <PopoverHeader className="border-b border-border/60 pb-2">
              <PopoverTitle className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <BookOpen className="size-3.5 text-brand" />
                <span>
                  {mentorName} — {courses.length} Courses
                </span>
              </PopoverTitle>
            </PopoverHeader>
            <ul className="mt-2 max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {courses.map((course) => (
                <li
                  key={course.id}
                  className="flex items-start gap-2 rounded-md bg-muted/40 px-2.5 py-1.5 text-xs text-foreground"
                >
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-brand" />
                  <span className="leading-snug">{course.title}</span>
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

export function AdminMentorsDataTable({
  items,
  totalCount,
  isLoading,
  pagination,
  onPaginationChange,
  globalFilter,
  onGlobalFilterChange,
  columnFilters,
  onColumnFiltersChange,
  onInviteMentor,
  onResendInvite,
  isResending = false,
  onRemoveMentor,
}: AdminMentorsDataTableProps) {
  const columns = useMemo<ColumnDef<AdminMentorRowDto>[]>(
    () => [
      {
        id: "mentor",
        accessorFn: (row) => `${row.fullName} ${row.email ?? ""}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Mentor" />
        ),
        meta: { label: "Mentor" },
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-[160px]">
              <div className="font-semibold text-foreground leading-snug">
                {item.fullName}
              </div>
              <div className="text-xs text-muted-foreground truncate max-w-[220px]">
                {item.email || "—"}
              </div>
            </div>
          );
        },
      },
      {
        id: "title",
        accessorKey: "title",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Title" />
        ),
        meta: { label: "Title" },
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground line-clamp-2 max-w-[220px]">
            {row.original.title || "SkillOS Mentor"}
          </span>
        ),
      },
      {
        id: "assignedCourses",
        accessorFn: (row) =>
          row.assignedCourses.map((c) => c.title).join(", ") || "Unassigned",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Assigned Courses" />
        ),
        meta: { label: "Assigned Courses" },
        enableSorting: false,
        cell: ({ row }) => (
          <AssignedCoursesCell
            courses={row.original.assignedCourses}
            mentorName={row.original.fullName}
          />
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        meta: { label: "Status" },
        cell: ({ row }) => <MentorStatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        enableColumnFilter: false,
        enableHiding: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              {item.rowKind === "invite" && item.status !== "Revoked" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isResending}
                  onClick={() => onResendInvite(item.id)}
                  className="h-8 gap-1.5 text-xs"
                >
                  <RefreshCw className="size-3.5" />
                  <span>Resend</span>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={
                  item.rowKind === "invite"
                    ? `Revoke invite for ${item.fullName}`
                    : `Remove ${item.fullName}`
                }
                title={
                  item.rowKind === "invite"
                    ? "Revoke Invitation"
                    : "Remove Mentor"
                }
                className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => onRemoveMentor(item)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          );
        },
      },
    ],
    [isResending, onRemoveMentor, onResendInvite],
  );

  const columnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(
    () => ({
      status: {
        type: "select",
        options: [
          { label: "Active", value: "Active" },
          { label: "Inactive", value: "Inactive" },
          { label: "Pending", value: "Pending" },
          { label: "Expired", value: "Expired" },
          { label: "Revoked", value: "Revoked" },
        ],
        placeholder: "All statuses",
      },
    }),
    [],
  );

  const tableHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Users className="size-4" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold text-foreground">
            Mentors Directory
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
      data={items}
      isLoading={isLoading}
      getRowId={(row) => `${row.rowKind}-${row.id}`}
      manualPagination={true}
      manualFiltering={true}
      rowCount={totalCount}
      pageCount={Math.max(1, Math.ceil(totalCount / pagination.pageSize))}
      state={{ pagination, globalFilter, columnFilters }}
      onPaginationChange={onPaginationChange}
      onGlobalFilterChange={onGlobalFilterChange}
      onColumnFiltersChange={onColumnFiltersChange}
      header={tableHeader}
      searchPlaceholder="Search mentors by name, email, or course..."
      searchClassName="h-9 w-[280px] sm:w-[360px] lg:w-[420px] rounded-lg bg-background text-xs sm:text-sm"
      enableColumnFilters={true}
      initialShowColumnFilters={true}
      columnFilterConfig={columnFilterConfig}
      enableColumnPinning={true}
      initialColumnPinning={{ right: ["actions"] }}
      showToolbar={true}
      showToolbarSearch={true}
      showPagination={true}
      pageSize={pagination.pageSize}
      pageSizeOptions={[10, 20, 50, 100]}
      showPageSizeSelect={true}
      itemLabel="mentors"
      enableDensity={true}
      defaultDensity="comfortable"
      enableExport={true}
      exportFilename="skillos-mentors.csv"
      className="rounded-2xl border-border shadow-none [&_th]:!px-4 [&_td]:!px-4 [&_td]:!py-3.5 [&_thead_tr:first-child_th]:!h-11 [&_thead_tr:first-child_th]:!text-xs [&_thead_tr:first-child_th]:!font-semibold [&_thead_tr:first-child_th]:!uppercase [&_thead_tr:first-child_th]:!tracking-wider [&_thead_tr:first-child_th]:!text-muted-foreground [&_thead_tr:nth-child(2)_th]:!bg-muted/25 [&_thead_tr:nth-child(2)_th]:!py-2 [&_thead_tr:nth-child(2)_input]:!h-8 [&_thead_tr:nth-child(2)_input]:!rounded-lg [&_thead_tr:nth-child(2)_input]:!text-xs [&_thead_tr:nth-child(2)_button]:!h-8 [&_thead_tr:nth-child(2)_button]:!rounded-lg [&_thead_tr:nth-child(2)_button]:!text-xs [&_thead_tr:nth-child(2)_[role=combobox]]:!h-8 [&_thead_tr:nth-child(2)_[role=combobox]]:!rounded-lg [&_thead_tr:nth-child(2)_[role=combobox]]:!text-xs"
      headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
      emptyStateEntityName="mentors"
      emptyStateHeading="No SkillOS mentors found"
      emptyStateDescription="Invite a SkillOS mentor to get started."
      emptyStateActionLabel={onInviteMentor ? "Invite SkillOS Mentor" : undefined}
      onEmptyStateAction={onInviteMentor}
      renderMobileItem={(item) => (
        <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-foreground truncate">
                {item.fullName}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {item.email || "—"}
              </div>
            </div>
            <MentorStatusBadge status={item.status} />
          </div>
          <div className="text-xs text-muted-foreground">{item.title}</div>
          <AssignedCoursesCell
            courses={item.assignedCourses}
            mentorName={item.fullName}
          />
          <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-2.5">
            {item.rowKind === "invite" && item.status !== "Revoked" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isResending}
                onClick={() => onResendInvite(item.id)}
              >
                <RefreshCw className="mr-1 size-3.5" />
                Resend
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => onRemoveMentor(item)}
            >
              <Trash2 className="mr-1 size-3.5" />
              {item.rowKind === "invite" ? "Revoke" : "Remove"}
            </Button>
          </div>
        </div>
      )}
    />
  );
}
