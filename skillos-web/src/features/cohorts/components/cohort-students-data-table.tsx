"use client";

import { useMemo } from "react";
import type { FilterFn } from "@tanstack/react-table";
import { ArrowRightLeft, Download, Plus, UserMinus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
  type ColumnFilterConfig,
} from "@/components/ui/data-table";
import { CohortMemberStatus, type CohortMemberDto } from "@/services/cohorts-api";
import { InviteStatusPill } from "@/components/shared/invite-status-pill";
import { cn } from "@/lib/utils";
import { MemberStatusBadge } from "./cohort-badges";
import { formatDisplayDate } from "@/lib/date-format";
import { getInitials } from "@/lib/initials";
import { StudentRowActions } from "./student-row-actions";

interface Props {
  members: CohortMemberDto[];
  isLoading: boolean;
  isCancelled: boolean;
  canAddMembers: boolean;
  canEditCohort: boolean;
  onExportCsv: () => void;
  onAddStudent: () => void;
  onTransfer: (member: CohortMemberDto) => void;
  onWithdraw: (member: CohortMemberDto) => void;
}

const dateRangeFilterFn: FilterFn<CohortMemberDto> = (row, _columnId, filterValue) => {
  const range = filterValue as { from?: Date; to?: Date } | undefined;
  if (!range?.from && !range?.to) return true;

  const joinedTime = new Date(row.original.joinedAt).getTime();
  if (Number.isNaN(joinedTime)) return false;

  if (range.from) {
    const fromStart = new Date(range.from);
    fromStart.setHours(0, 0, 0, 0);
    if (joinedTime < fromStart.getTime()) return false;
  }

  if (range.to) {
    const toEnd = new Date(range.to);
    toEnd.setHours(23, 59, 59, 999);
    if (joinedTime > toEnd.getTime()) return false;
  }

  return true;
};

const statusExactFilterFn: FilterFn<CohortMemberDto> = (row, _columnId, filterValue) => {
  if (!filterValue) return true;
  if (row.original.isPendingInvite) {
    return (row.original.inviteStatus || "Invited") === String(filterValue);
  }
  return String(row.original.status) === String(filterValue);
};

export function CohortStudentsDataTable({
  members,
  isLoading,
  isCancelled,
  canAddMembers,
  canEditCohort,
  onExportCsv,
  onAddStudent,
  onTransfer,
  onWithdraw,
}: Props) {
  const columns = useMemo<ColumnDef<CohortMemberDto>[]>(
    () => [
      {
        id: "student",
        accessorFn: (row) => `${row.fullName} ${row.email}`,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Student" />,
        cell: ({ row }) => {
          const m = row.original;
          return (
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  m.isPendingInvite
                    ? "bg-slate-100 text-slate-600 dark:bg-muted dark:text-muted-foreground"
                    : "bg-brand/10 text-brand",
                )}
              >
                {getInitials(m.fullName)}
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-foreground">{m.fullName}</div>
                <div className="text-xs text-muted-foreground">{m.email}</div>
              </div>
            </div>
          );
        },
      },
      {
        id: "joinedAt",
        accessorFn: (row) => row.joinedAt,
        filterFn: dateRangeFilterFn,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Joined / Invited" />,
        cell: ({ row }) => {
          const m = row.original;
          return (
            <div className="flex flex-col">
              <span className="text-xs tabular-nums text-muted-foreground">
                {formatDisplayDate(m.joinedAt)}
              </span>
              {m.isPendingInvite && (
                <span className="text-[11px] text-muted-foreground">Invite sent</span>
              )}
            </div>
          );
        },
      },
      {
        id: "status",
        accessorFn: (row) => (row.isPendingInvite ? (row.inviteStatus || "Invited") : String(row.status)),
        filterFn: statusExactFilterFn,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
        cell: ({ row }) => {
          const m = row.original;
          if (m.isPendingInvite) {
            return <InviteStatusPill status={m.inviteStatus || "Invited"} />;
          }
          return (
            <div>
              <MemberStatusBadge status={m.status} />
              {m.transferredToCohortName && (
                <div className="mt-0.5 text-[11px] text-muted-foreground">→ {m.transferredToCohortName}</div>
              )}
              {m.leftReason && (
                <div className="mt-0.5 text-[11px] text-muted-foreground">Reason: {m.leftReason}</div>
              )}
            </div>
          );
        },
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        enableColumnFilter: false,
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => {
          const m = row.original;
          if (isCancelled || !canEditCohort) {
            return null;
          }
          if (m.isPendingInvite) {
            return (
              <StudentRowActions
                student={{
                  id: m.id,
                  fullName: m.fullName,
                  email: m.email,
                  rollNumber: m.rollNumber,
                  cohortId: m.cohortId,
                  status: m.inviteStatus || "Invited",
                  isPendingInvite: true,
                }}
              />
            );
          }
          if (m.status !== CohortMemberStatus.Active) {
            return null;
          }
          return (
            <div className="flex justify-end">
              <div className="inline-flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onTransfer(m)}
                  className="h-8 gap-1 rounded-md border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-brand-tint hover:text-brand cursor-pointer"
                >
                  <ArrowRightLeft className="size-3.5" />
                  Transfer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onWithdraw(m)}
                  className="h-8 gap-1 rounded-md border-border bg-muted/40 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <UserMinus className="size-3.5" />
                  Withdraw
                </Button>
                <StudentRowActions
                  student={{
                    id: m.learnerId,
                    fullName: m.fullName,
                    email: m.email,
                    rollNumber: m.rollNumber,
                    cohortId: m.cohortId,
                    status: "Enrolled",
                  }}
                />
              </div>
            </div>
          );
        },
      },
    ],
    [isCancelled, canEditCohort, onTransfer, onWithdraw],
  );

  const columnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(
    () => ({
      student: {
        type: "text",
        placeholder: "Filter student...",
      },
      joinedAt: {
        type: "date",
      },
      status: {
        type: "select",
        placeholder: "All Status",
        options: [
          { label: "Active", value: String(CohortMemberStatus.Active) },
          { label: "Invited", value: "Invited" },
          { label: "Expired", value: "Expired" },
          { label: "Revoked", value: "Revoked" },
          { label: "Completed", value: String(CohortMemberStatus.Completed) },
          { label: "Withdrawn", value: String(CohortMemberStatus.Withdrawn) },
          { label: "Transferred", value: String(CohortMemberStatus.Transferred) },
        ],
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
          <h2 className="text-[15px] font-semibold text-foreground">Enrolled Students</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-muted dark:text-slate-300">
            {members.length} {members.length === 1 ? "student" : "students"}
          </span>
        </div>
      </div>
    </div>
  );

  const toolbarActions = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={onExportCsv}
        className="h-9 gap-1.5 rounded-md border-brand/25 bg-muted/40 px-3 text-xs font-medium text-foreground hover:bg-brand-tint cursor-pointer"
      >
        <Download className="size-3.5 text-brand" />
        Export
      </Button>
      {!isCancelled && canAddMembers && (
        <Button
          type="button"
          onClick={onAddStudent}
          className="h-9 gap-1.5 rounded-md bg-brand px-3.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-brand-hover cursor-pointer"
        >
          <Plus className="size-3.5" />
          Add / Bulk Import Students
        </Button>
      )}
    </div>
  );

  return (
    <DataTable
      columns={columns}
      data={members}
      isLoading={isLoading}
      header={tableHeader}
      toolbarActions={toolbarActions}
      searchPlaceholder="Search students by name or email..."
      searchClassName="h-9 w-[240px] sm:w-[300px] rounded-lg bg-background text-xs sm:text-sm"
      enableColumnFilters={true}
      initialShowColumnFilters={true}
      columnFilterConfig={columnFilterConfig}
      showToolbar={true}
      showToolbarSearch={true}
      showPagination={true}
      pageSize={10}
      pageSizeOptions={[10, 20, 50, 100]}
      showPageSizeSelect={true}
      enableDensity={true}
      defaultDensity="comfortable"
      className="rounded-[18px] border-border shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)] [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_th]:!h-11 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-wider [&_th]:!text-muted-foreground"
      headerClassName="bg-brand-tint/75 dark:bg-muted/40 [&_th]:!bg-transparent"
      emptyStateEntityName="students"
      emptyStateHeading="No students in this cohort yet"
      emptyStateDescription="Add students individually or upload a CSV to enroll learners."
      emptyStateActionLabel={!isCancelled && canAddMembers ? "Add Student" : undefined}
      onEmptyStateAction={!isCancelled && canAddMembers ? onAddStudent : undefined}
      renderMobileItem={(m) => (
        <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-brand/40">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  m.isPendingInvite
                    ? "bg-slate-100 text-slate-600 dark:bg-muted dark:text-muted-foreground"
                    : "bg-brand/10 text-brand",
                )}
              >
                {getInitials(m.fullName)}
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground">{m.fullName}</div>
                <div className="text-xs text-muted-foreground">{m.email}</div>
              </div>
            </div>
            {m.isPendingInvite ? (
              <InviteStatusPill status={m.inviteStatus || "Invited"} />
            ) : (
              <MemberStatusBadge status={m.status} />
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
            <span>
              {m.isPendingInvite ? "Invited" : "Joined"} {formatDisplayDate(m.joinedAt)}
            </span>
            {!m.isPendingInvite && m.status === CohortMemberStatus.Active && !isCancelled && canEditCohort && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onTransfer(m)}
                  className="font-semibold text-brand hover:underline cursor-pointer"
                >
                  Transfer
                </button>
                <button
                  type="button"
                  onClick={() => onWithdraw(m)}
                  className="font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Withdraw
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    />
  );
}
