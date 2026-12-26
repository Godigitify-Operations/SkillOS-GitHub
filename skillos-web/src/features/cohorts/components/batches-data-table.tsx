"use client";

import { useMemo } from "react";
import type { ColumnFiltersState, OnChangeFn, PaginationState } from "@tanstack/react-table";
import Link from "next/link";
import {
  BookOpen,
  MoreHorizontal,
  UserCheck,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  instituteBatchDetailPath,
  INSTITUTE_COURSES_PATH,
  instituteNewCoursePath,
} from "@/lib/routes";
import {
  CohortStatus,
  CohortType,
  type CohortListItemDto,
} from "@/services/cohorts-api";
import { useCohortLookups } from "../data/queries";
import { CohortStatusBadge } from "./cohort-badges";
import { formatDisplayDate } from "@/lib/date-format";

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
  onCreateBatch?: () => void;
  onAddStudent: (item: CohortListItemDto) => void;
  onAddMentor?: (item: CohortListItemDto) => void;
  onEditBatch: (item: CohortListItemDto) => void;
  onChangeStatus?: (item: CohortListItemDto, status: CohortStatus) => void;
  onDeleteBatch?: (item: CohortListItemDto) => void;
}

function getLastSemester(item: CohortListItemDto): number | null {
  if (item.semesters && item.semesters.length > 0) {
    return Math.max(...item.semesters);
  }
  return item.currentSemester ?? null;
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
  onAddMentor,
  onEditBatch,
  onChangeStatus,
  onDeleteBatch,
}: Props) {
  const { data: lookups } = useCohortLookups();
  const columns = useMemo<ColumnDef<CohortListItemDto>[]>(
    () => [
      {
        id: "name",
        accessorFn: (row) => `${row.name} ${row.programmeCode ?? ""} ${row.programmeName ?? ""} ${row.courseName ?? ""}`,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Batch Name" />,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <Link
              href={instituteBatchDetailPath(item.id)}
              className="inline-flex items-center gap-2.5 text-[15px] font-bold text-foreground transition-colors hover:text-brand"
            >
              <Users className="size-4 shrink-0 text-brand" />
              <span>{item.name}</span>
            </Link>
          );
        },
      },
      {
        id: "program",
        accessorFn: (row) =>
          row.cohortType === CohortType.University
            ? (row.programmeCode || row.programmeName || row.universityName || "—")
            : (row.courseName || "—"),
        header: ({ column }) => <DataTableColumnHeader column={column} title="Program" />,
        cell: ({ getValue }) => (
          <span className="text-xs sm:text-sm text-foreground/80">{String(getValue() ?? "—")}</span>
        ),
      },
      {
        id: "semester",
        accessorFn: (row) => {
          const lastSem = getLastSemester(row);
          return lastSem !== null ? `Sem ${lastSem}` : "—";
        },
        header: ({ column }) => <DataTableColumnHeader column={column} title="Semester" />,
        cell: ({ row }) => {
          const lastSem = getLastSemester(row.original);
          return lastSem !== null ? (
            <span className="inline-flex items-center rounded-md bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand">
              Sem {lastSem}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          );
        },
      },
      {
        id: "students",
        accessorFn: (row) => row.enrolledCount,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Students" />,
        cell: ({ row }) => {
          const item = row.original;
          const isReadOnly =
            item.status === CohortStatus.Cancelled || item.status === CohortStatus.Completed;
          if (isReadOnly) {
            return item.enrolledCount === 0 ? (
              <span className="text-xs sm:text-sm text-muted-foreground">0</span>
            ) : (
              <Link
                href={instituteBatchDetailPath(item.id)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tabular-nums text-foreground hover:text-brand"
              >
                <Users className="size-3.5 text-muted-foreground" />
                <span>{item.enrolledCount}</span>
              </Link>
            );
          }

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
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tabular-nums text-foreground hover:text-brand cursor-pointer"
            >
              <Users className="size-3.5 text-muted-foreground" />
              <span>{item.enrolledCount}</span>
            </button>
          );
        },
      },
      {
        id: "mentors",
        accessorFn: (row) => `${row.leadInstructorName ?? ""} ${row.mentorCount ?? 0}`,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Faculty Mentors" />,
        cell: ({ row }) => {
          const item = row.original;
          const mentorCount = item.mentorCount ?? (item.leadInstructorName ? 1 : 0);
          const isReadOnly =
            item.status === CohortStatus.Cancelled || item.status === CohortStatus.Completed;

          if (isReadOnly) {
            return mentorCount === 0 ? (
              <span className="text-xs text-muted-foreground">—</span>
            ) : (
              <Link
                href={instituteBatchDetailPath(item.id)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tabular-nums text-foreground hover:text-brand"
              >
                <UserCheck className="size-3.5 text-muted-foreground" />
                <span>{mentorCount}</span>
              </Link>
            );
          }

          if (mentorCount === 0) {
            return onAddMentor ? (
              <button
                type="button"
                onClick={() => onAddMentor(item)}
                className="text-xs sm:text-sm font-semibold text-brand underline underline-offset-2 hover:text-brand/80 cursor-pointer"
              >
                +Add Mentor
              </button>
            ) : (
              <span className="text-xs text-muted-foreground">—</span>
            );
          }

          return (
            <button
              type="button"
              onClick={() => onAddMentor?.(item)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tabular-nums text-foreground hover:text-brand cursor-pointer"
            >
              <UserCheck className="size-3.5 text-muted-foreground" />
              <span>{mentorCount}</span>
            </button>
          );
        },
      },
      {
        id: "courses",
        accessorFn: (row) => {
          if (row.courses && row.courses.length > 0) {
            return row.courses.map((c) => `${c.title} ${c.courseCode ?? ""}`).join(" ");
          }
          return row.courseName ?? "";
        },
        header: ({ column }) => <DataTableColumnHeader column={column} title="Courses" />,
        cell: ({ row }) => {
          const item = row.original;
          const linkedCourses =
            item.courses && item.courses.length > 0
              ? item.courses
              : item.courseName
                ? [{ id: item.courseId ?? "", title: item.courseName, slug: null }]
                : [];

          if (linkedCourses.length === 0) {
            return (
              <Link
                href={instituteNewCoursePath({
                  programmeId: item.programmeId,
                  batchId: item.id,
                })}
                className="text-xs sm:text-sm font-semibold text-brand underline underline-offset-2 hover:text-brand/80"
              >
                +Add Course
              </Link>
            );
          }

          const firstCourse = linkedCourses[0];
          const remainingCount = linkedCourses.length - 1;
          const content = (
            <>
              <BookOpen className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate max-w-[200px]">{firstCourse.title}</span>
            </>
          );

          return (
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-foreground/80">
              {firstCourse.slug ? (
                <Link
                  href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(firstCourse.slug)}`}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-brand"
                >
                  {content}
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5">{content}</span>
              )}
              {remainingCount > 0 && (
                <span
                  title={linkedCourses.slice(1).map((c) => c.title).join(", ")}
                  className="rounded-md bg-brand-tint px-1.5 py-0.5 text-[11px] font-semibold text-brand"
                >
                  +{remainingCount}
                </span>
              )}
            </div>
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
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs sm:text-sm tabular-nums text-muted-foreground">
            {formatDisplayDate(row.original.createdAt)}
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
          const isCancelled = item.status === CohortStatus.Cancelled;
          const isCompleted = item.status === CohortStatus.Completed;
          const isInProgress = item.status === CohortStatus.InProgress;
          const isReadOnly = isCancelled || isCompleted;
          const canDelete =
            Boolean(onDeleteBatch) &&
            !item.hasAttachedData &&
            item.enrolledCount === 0 &&
            !isInProgress &&
            !isCompleted;
          const canComplete = Boolean(onChangeStatus) && !isReadOnly;
          const canCancel = Boolean(onChangeStatus) && !isReadOnly;
          const hasLifecycleActions = canComplete || canCancel || canDelete;

          return (
            <div className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`Actions for ${item.name}`}
                  className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground transition-colors hover:border-brand/40 hover:bg-brand-tint hover:text-brand cursor-pointer"
                >
                  <MoreHorizontal className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem render={<Link href={instituteBatchDetailPath(item.id)} />}>
                    View Details
                  </DropdownMenuItem>
                  {!isReadOnly && (
                    <>
                      <DropdownMenuItem onClick={() => onAddStudent(item)}>
                        + Add Student
                      </DropdownMenuItem>
                      {onAddMentor && (
                        <DropdownMenuItem onClick={() => onAddMentor(item)}>
                          + Add Mentor
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        render={
                          <Link
                            href={instituteNewCoursePath({
                              programmeId: item.programmeId,
                              batchId: item.id,
                            })}
                          />
                        }
                      >
                        + Add Course
                      </DropdownMenuItem>
                      {item.cohortType !== CohortType.Public && (
                        <DropdownMenuItem onClick={() => onEditBatch(item)}>
                          Edit Batch
                        </DropdownMenuItem>
                      )}
                    </>
                  )}
                  {hasLifecycleActions && (
                    <>
                      <DropdownMenuSeparator />
                      {canComplete && (
                        <DropdownMenuItem onClick={() => onChangeStatus?.(item, CohortStatus.Completed)}>
                          Mark Completed
                        </DropdownMenuItem>
                      )}
                      {canCancel && (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => onChangeStatus?.(item, CohortStatus.Cancelled)}
                        >
                          Cancel Batch
                        </DropdownMenuItem>
                      )}
                      {canDelete && (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => onDeleteBatch?.(item)}
                        >
                          Delete Batch
                        </DropdownMenuItem>
                      )}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [onAddMentor, onAddStudent, onChangeStatus, onDeleteBatch, onEditBatch],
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
      name: {
        type: "text",
        placeholder: "Filter batch...",
      },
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
      students: {
        type: "number",
      },
      mentors: {
        type: "number",
      },
      courses: {
        type: "text",
        placeholder: "Filter course...",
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
      createdAt: {
        type: "date",
      },
    };
  }, [lookups]);

  const tableHeader = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Users className="size-4" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold text-foreground">
            Academic Batches &amp; Cohorts
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-muted dark:text-slate-300">
            {totalCount} {totalCount === 1 ? "batch" : "batches"}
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
      searchClassName="h-9 w-[280px] sm:w-[360px] lg:w-[440px] rounded-lg bg-background text-xs sm:text-sm"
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
      enableDensity={true}
      defaultDensity="comfortable"
      enableExport={true}
      exportFilename="student-batches.csv"
      className="rounded-2xl border-border shadow-none [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_td]:!text-[15px] [&_thead_tr:first-child_th]:!h-12 [&_thead_tr:first-child_th]:!text-sm [&_thead_tr:first-child_th]:!font-semibold [&_thead_tr:first-child_th]:!text-foreground [&_thead_tr:nth-child(2)_th]:!bg-muted/25 [&_thead_tr:nth-child(2)_th]:!py-2 [&_thead_tr:nth-child(2)_input]:!h-8 [&_thead_tr:nth-child(2)_input]:!rounded-lg [&_thead_tr:nth-child(2)_input]:!text-xs [&_thead_tr:nth-child(2)_button]:!h-8 [&_thead_tr:nth-child(2)_button]:!rounded-lg [&_thead_tr:nth-child(2)_button]:!text-xs [&_thead_tr:nth-child(2)_[role=combobox]]:!h-8 [&_thead_tr:nth-child(2)_[role=combobox]]:!rounded-lg [&_thead_tr:nth-child(2)_[role=combobox]]:!text-xs"
      headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
      emptyStateEntityName="batches"
      emptyStateHeading="No cohorts yet"
      emptyStateDescription={
        onCreateBatch
          ? "Create your first academic batch or cohort to start enrolling students and assigning courses."
          : "No batches are assigned to you yet."
      }
      emptyStateActionLabel={onCreateBatch ? "Create a Batch" : undefined}
      onEmptyStateAction={onCreateBatch}
      renderMobileItem={(item) => (
        <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-brand/40">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={instituteBatchDetailPath(item.id)}
              className="text-sm font-semibold text-foreground hover:text-brand"
            >
              {item.name}
            </Link>
            <CohortStatusBadge status={item.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            {item.cohortType === CohortType.University
              ? item.programmeCode || item.programmeName || item.universityName || "—"
              : item.courseName || "—"}
            {(() => {
              const lastSem = getLastSemester(item);
              return lastSem !== null ? ` • Sem ${lastSem}` : "";
            })()}
          </p>
          <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span>{item.enrolledCount} students</span>
            <Link
              href={instituteBatchDetailPath(item.id)}
              className="font-semibold text-brand hover:underline"
            >
              View Batch →
            </Link>
          </div>
        </div>
      )}
    />
  );
}
