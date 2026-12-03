"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnDef,
} from "@/components/ui/data-table";
import type { InstituteStudentTableRowDto } from "@/services/institute-students-api";

interface CohortSummary {
  name: string;
  code?: string;
  studentCount?: number;
}

interface Props {
  students: InstituteStudentTableRowDto[];
  cohorts?: CohortSummary[];
  isLoading: boolean;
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
  cohorts = [],
  isLoading,
  onOpenInviteModal,
}: Props) {
  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const cohortNames = useMemo(() => {
    const names = new Set<string>(cohorts.map((c) => c.name));
    for (const s of students) {
      names.add(s.cohortName || "General Pool");
    }
    return Array.from(names);
  }, [cohorts, students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const cohort = s.cohortName || "General Pool";
      if (cohortFilter !== "all" && cohort.toLowerCase() !== cohortFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter !== "all" && s.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        const hay = `${s.fullName} ${s.email} ${s.rollNumber || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, search, cohortFilter, statusFilter]);

  const hasActiveFilters = Boolean(search) || cohortFilter !== "all" || statusFilter !== "all";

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

  const tableHeader = (
    <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-[#ECF1FE] text-[#3346C9]">
          <Users className="size-4" />
        </div>
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-bold text-[#16163A]">
            Enrolled &amp; Invited Students
          </h2>
          <span className="rounded-full bg-[#F7F8FE] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#5B5F7A]">
            {filteredStudents.length} total
          </span>
        </div>
      </div>
    </div>
  );

  const toolbarActions = (
    <div className="flex flex-1 flex-wrap items-center gap-2.5">
      <div className="relative min-w-[220px] flex-1 sm:max-w-[280px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student, email, or roll..."
          className="h-9 rounded-lg bg-background pl-8.5 pr-8 text-xs sm:text-sm"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <Select value={cohortFilter} onValueChange={(val) => setCohortFilter(val || "all")}>
        <SelectTrigger className="h-9 min-w-[160px] max-w-[220px] rounded-lg bg-background text-xs font-medium">
          <SelectValue placeholder="All Cohorts">
            {cohortFilter === "all" ? "All Cohorts" : cohortFilter}
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value="all">All Cohorts</SelectItem>
          {cohortNames.map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-muted/60 p-1">
        {[
          { value: "all", label: "All" },
          { value: "enrolled", label: "Enrolled" },
          { value: "invited", label: "Invited" },
        ].map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                "inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium transition-all cursor-pointer",
                active
                  ? "bg-card font-semibold text-[#16163A] shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setSearch("");
            setCohortFilter("all");
            setStatusFilter("all");
          }}
          className="h-9 gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      )}
    </div>
  );

  return (
    <DataTable
      columns={columns}
      data={filteredStudents}
      isLoading={isLoading}
      header={tableHeader}
      showToolbar={true}
      showToolbarSearch={false}
      toolbarActions={toolbarActions}
      showFilterIndicator={false}
      enableColumnFilters={false}
      initialShowColumnFilters={false}
      showPagination={true}
      pageSize={10}
      pageSizeOptions={[10, 20, 50, 100]}
      showPageSizeSelect={true}
      enableDensity={true}
      defaultDensity="comfortable"
      enableExport={true}
      exportFilename="institute-students.csv"
      className="rounded-[18px] border-[#EDEBF8] shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)] [&_th]:!px-3 [&_td]:!px-3 [&_td]:!py-3.5 [&_th]:!h-11 [&_th]:!text-[11px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-wider [&_th]:!text-[#3F4670]"
      headerClassName="bg-[#EEF2FF]/75 dark:bg-muted/40 [&_th]:!bg-transparent"
      emptyStateEntityName="students"
      emptyStateHeading="No students found"
      emptyStateDescription="No students match the criteria or no invitations have been accepted yet."
      emptyStateActionLabel="Invite Students"
      onEmptyStateAction={onOpenInviteModal}
    />
  );
}
