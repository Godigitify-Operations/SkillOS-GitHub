"use client";

import { useState } from "react";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstituteBatches } from "@/features/institute-students/data/queries";
import { useInstituteMentors } from "../data/queries";
import { formatLocalDate } from "@/lib/date-format";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { FacultyMentorsTable } from "./faculty-mentors-table";

interface Props {
  onCreateBatch?: () => void;
}

export function FacultyMentorsTab({ onCreateBatch }: Props) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [globalFilter, setGlobalFilter] = useState("");
  const debouncedSearch = useDebouncedValue(globalFilter.trim(), 300);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const mentorFilter = columnFilters.find((f) => f.id === "mentor")?.value;
  const cohortFilter = columnFilters.find((f) => f.id === "cohortName")?.value;
  const statusFilter = columnFilters.find((f) => f.id === "status")?.value;
  const dateFilter = columnFilters.find((f) => f.id === "date")?.value as
    | { from?: Date; to?: Date }
    | undefined;

  const { data: batchesData } = useInstituteBatches();
  const { data: mentorsData, isLoading, isError, refetch } = useInstituteMentors({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch || undefined,
    mentor: typeof mentorFilter === "string" && mentorFilter.trim() ? mentorFilter.trim() : undefined,
    cohortId: typeof cohortFilter === "string" && cohortFilter !== "__all__" ? cohortFilter : undefined,
    status: typeof statusFilter === "string" && statusFilter !== "__all__" ? statusFilter : undefined,
    dateFrom: dateFilter?.from ? formatLocalDate(dateFilter.from) : undefined,
    dateTo: dateFilter?.to ? formatLocalDate(dateFilter.to) : undefined,
  });

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card py-14 text-center">
        <AlertCircle className="size-8 text-destructive" />
        <p className="text-sm font-semibold text-foreground">Failed to load faculty mentors.</p>
        <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <FacultyMentorsTable
      mentors={mentorsData?.items ?? []}
      totalCount={mentorsData?.totalCount ?? 0}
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
