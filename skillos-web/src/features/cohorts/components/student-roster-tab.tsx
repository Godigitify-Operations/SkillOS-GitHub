"use client";

import { useState } from "react";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useInstituteBatches,
  useInstituteStudents,
} from "@/features/institute-students/data/queries";
import { formatLocalDate } from "@/lib/date-format";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { StudentRosterTable } from "./student-roster-table";

interface Props {
  onCreateBatch?: () => void;
}

export function StudentRosterTab({ onCreateBatch }: Props) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [globalFilter, setGlobalFilter] = useState("");
  const debouncedSearch = useDebouncedValue(globalFilter.trim(), 300);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const studentFilter = columnFilters.find((f) => f.id === "student")?.value;
  const rollNumberFilter = columnFilters.find((f) => f.id === "rollNumber")?.value;
  const batchFilter = columnFilters.find((f) => f.id === "cohortName")?.value;
  const statusFilter = columnFilters.find((f) => f.id === "status")?.value;
  const dateFilter = columnFilters.find((f) => f.id === "date")?.value as
    | { from?: Date; to?: Date }
    | undefined;

  const cohortId =
    typeof batchFilter === "string" && batchFilter.startsWith("id:")
      ? batchFilter.slice(3)
      : undefined;
  const batchName =
    typeof batchFilter === "string" && batchFilter.startsWith("name:")
      ? batchFilter.slice(5)
      : undefined;

  const status =
    typeof statusFilter === "string" && statusFilter !== "__all__"
      ? statusFilter
      : undefined;

  const { data: batchesData } = useInstituteBatches();
  const { data: studentsData, isLoading, isError, refetch } = useInstituteStudents({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch || undefined,
    student: typeof studentFilter === "string" && studentFilter.trim() ? studentFilter.trim() : undefined,
    rollNumber: typeof rollNumberFilter === "string" && rollNumberFilter.trim() ? rollNumberFilter.trim() : undefined,
    cohortId,
    batchName,
    status,
    dateFrom: dateFilter?.from ? formatLocalDate(dateFilter.from) : undefined,
    dateTo: dateFilter?.to ? formatLocalDate(dateFilter.to) : undefined,
  });

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card py-14 text-center">
        <AlertCircle className="size-8 text-destructive" />
        <p className="text-sm font-semibold text-foreground">Failed to load student roster.</p>
        <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <StudentRosterTable
      students={studentsData?.items ?? []}
      totalCount={studentsData?.totalCount ?? 0}
      batches={batchesData?.batches ?? []}
      isLoading={isLoading}
      pagination={pagination}
      onPaginationChange={setPagination}
      globalFilter={globalFilter}
      onGlobalFilterChange={(updater) => {
        setGlobalFilter(updater);
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
      }}
      columnFilters={columnFilters}
      onColumnFiltersChange={(updater) => {
        setColumnFilters(updater);
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
      }}
      onCreateBatch={onCreateBatch}
    />
  );
}
