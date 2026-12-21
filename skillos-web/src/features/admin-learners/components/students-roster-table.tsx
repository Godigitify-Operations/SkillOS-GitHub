"use client";

import { useCallback, useMemo, useState } from "react";
import type { ColumnFiltersState, OnChangeFn, PaginationState } from "@tanstack/react-table";
import {
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MoreVertical,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { STUDENT_ROLL_NUMBER_MAX_LENGTH } from "@/services/institute-students-api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { getErrorMessage } from "@/services/errors";
import { formatDisplayDate } from "@/lib/date-format";
import {
  useRemoveAdminLearnerMutation,
  useResendAdminLearnerInviteMutation,
  useRevokeAdminLearnerInviteMutation,
  useUpdateAdminLearnerRollNumberMutation,
} from "../data/queries";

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
  const [selectedStudent, setSelectedStudent] = useState<AdminLearnerTableRowDto | null>(null);
  const [rollDraft, setRollDraft] = useState("");
  const [removeTarget, setRemoveTarget] = useState<AdminLearnerTableRowDto | null>(null);

  const resendMutation = useResendAdminLearnerInviteMutation();
  const revokeMutation = useRevokeAdminLearnerInviteMutation();
  const removeMutation = useRemoveAdminLearnerMutation();
  const updateRollMutation = useUpdateAdminLearnerRollNumberMutation();

  const handleResend = useCallback(async (student: AdminLearnerTableRowDto) => {
    try {
      await resendMutation.mutateAsync(student.id);
      toast.success(`Invitation resent to ${student.email}.`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to resend invitation."));
    }
  }, [resendMutation]);

  const handleRevoke = useCallback(async (student: AdminLearnerTableRowDto) => {
    try {
      await revokeMutation.mutateAsync(student.id);
      toast.success(`Invitation revoked for ${student.email}.`);
      setSelectedStudent((prev) => (prev?.id === student.id ? { ...prev, status: "Revoked" } : prev));
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to revoke invitation."));
    }
  }, [revokeMutation]);

  const handleSaveRollNumber = useCallback(async () => {
    if (!selectedStudent) return;
    const nextRoll = rollDraft.trim() || null;
    try {
      await updateRollMutation.mutateAsync({ id: selectedStudent.id, rollNumber: nextRoll });
      toast.success("Roll number updated.");
      setSelectedStudent((prev) => (prev ? { ...prev, rollNumber: nextRoll } : prev));
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update roll number."));
    }
  }, [rollDraft, selectedStudent, updateRollMutation]);

  const handleConfirmRemove = useCallback(async () => {
    if (!removeTarget) return;
    try {
      await removeMutation.mutateAsync(removeTarget.id);
      toast.success(`Removed ${removeTarget.fullName || removeTarget.email}.`);
      setSelectedStudent((prev) => (prev?.id === removeTarget.id ? null : prev));
      setRemoveTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to remove student."));
    }
  }, [removeMutation, removeTarget]);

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
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const student = row.original;
          const statusLower = student.status.toLowerCase();
          const canResend = statusLower === "invited" || statusLower === "expired";
          const canRevoke = statusLower === "invited";
          return (
            <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Actions for ${student.fullName || student.email}`}
                    />
                  }
                >
                  <MoreVertical className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  {canResend && (
                    <DropdownMenuItem onClick={() => void handleResend(student)}>
                      <Send className="mr-2 size-3.5" />
                      Resend Invite
                    </DropdownMenuItem>
                  )}
                  {canRevoke && (
                    <DropdownMenuItem onClick={() => void handleRevoke(student)}>
                      <Ban className="mr-2 size-3.5" />
                      Revoke Invite
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setRemoveTarget(student)}
                  >
                    <Trash2 className="mr-2 size-3.5" />
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [handleResend, handleRevoke]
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
        showCounts: false,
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
    <>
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
        onRowClick={(row) => {
          setSelectedStudent(row);
          setRollDraft(row.rollNumber ?? "");
        }}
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

      <Dialog open={Boolean(selectedStudent)} onOpenChange={(open) => { if (!open) setSelectedStudent(null); }}>
        <DialogContent className="w-full sm:max-w-[500px] rounded-2xl p-6">
          {selectedStudent && (
            <div className="flex flex-col gap-5">
              <DialogHeader className="p-0 text-left">
                <div className="flex items-start gap-3.5 pr-6">
                  <Avatar className="size-12 shrink-0 ring-2 ring-brand/15">
                    <AvatarImage src={selectedStudent.profileImageUrl ?? undefined} alt={selectedStudent.fullName} />
                    <AvatarFallback className="bg-brand/10 text-sm font-bold text-brand">
                      {(selectedStudent.fullName || selectedStudent.email).slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <DialogTitle className="truncate text-lg font-bold">
                        {selectedStudent.fullName || selectedStudent.email}
                      </DialogTitle>
                      <Badge variant="secondary" className="text-[11px]">
                        {selectedStudent.status}
                      </Badge>
                    </div>
                    <DialogDescription className="mt-0.5 flex items-center gap-1.5 truncate text-xs">
                      <Mail className="size-3.5 shrink-0" />
                      <span className="truncate">{selectedStudent.email}</span>
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/20 p-4 text-sm sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Institute</p>
                  <p className="mt-0.5 font-semibold text-foreground">{selectedStudent.universityName || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Batch / Cohort</p>
                  <p className="mt-0.5 font-semibold text-foreground">{selectedStudent.cohortName || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {selectedStudent.status.toLowerCase() === "enrolled" ? "Enrolled Date" : "Invited Date"}
                  </p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {formatDisplayDate(selectedStudent.activatedAt || selectedStudent.createdAt, "—")}
                  </p>
                </div>
                <div className="sm:col-span-2 border-t border-border/60 pt-3">
                  <Field className="gap-1.5">
                    <FieldLabel
                      htmlFor="student-roll-input"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Roll Number
                    </FieldLabel>
                    <div className="flex items-center gap-2">
                      <Input
                        id="student-roll-input"
                        type="text"
                        maxLength={STUDENT_ROLL_NUMBER_MAX_LENGTH}
                        value={rollDraft}
                        onChange={(e) => setRollDraft(e.target.value)}
                        placeholder="e.g. CS-2024-001"
                        className="h-9 flex-1 rounded-lg bg-background px-3 font-mono text-xs placeholder:font-sans"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={updateRollMutation.isPending || rollDraft.trim() === (selectedStudent.rollNumber ?? "")}
                        onClick={() => void handleSaveRollNumber()}
                        className="h-9 rounded-lg bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover"
                      >
                        {updateRollMutation.isPending ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </Field>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={removeMutation.isPending}
                  onClick={() => setRemoveTarget(selectedStudent)}
                  className="h-9 rounded-lg px-3.5 text-xs font-semibold"
                >
                  <Trash2 className="mr-1.5 size-3.5" />
                  Remove
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedStudent.status.toLowerCase() === "invited" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={revokeMutation.isPending}
                      onClick={() => void handleRevoke(selectedStudent)}
                      className="h-9 rounded-lg px-3.5 text-xs font-semibold"
                    >
                      <Ban className="mr-1.5 size-3.5" />
                      Revoke Invite
                    </Button>
                  )}
                  {(selectedStudent.status.toLowerCase() === "invited" || selectedStudent.status.toLowerCase() === "expired") && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={resendMutation.isPending}
                      onClick={() => void handleResend(selectedStudent)}
                      className="h-9 rounded-lg px-3.5 text-xs font-semibold"
                    >
                      <Send className="mr-1.5 size-3.5" />
                      Resend Invite
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        variant="danger"
        title="Remove Student"
        description={
          removeTarget
            ? `Are you sure you want to remove "${removeTarget.fullName || removeTarget.email}"?`
            : undefined
        }
        confirmText="Remove"
        loading={removeMutation.isPending}
        closeOnConfirm={false}
        onConfirm={handleConfirmRemove}
      />
    </>
  );
}
