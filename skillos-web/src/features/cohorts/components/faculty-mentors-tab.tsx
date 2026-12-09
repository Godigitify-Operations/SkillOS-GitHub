"use client";

import { useEffect, useState } from "react";
import type { ColumnFiltersState, PaginationState } from "@tanstack/react-table";
import { useInstituteBatches } from "@/features/institute-students/data/queries";
import { useInstituteMentors } from "../data/queries";
import { formatLocalDate } from "@/lib/date-format";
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
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(globalFilter.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [globalFilter]);

  const mentorFilter = columnFilters.find((f) => f.id === "mentor")?.value;
  const cohortFilter = columnFilters.find((f) => f.id === "cohortName")?.value;
  const statusFilter = columnFilters.find((f) => f.id === "status")?.value;
  const dateFilter = columnFilters.find((f) => f.id === "date")?.value as
    | { from?: Date; to?: Date }
    | undefined;

  const { data: batchesData } = useInstituteBatches();
  const { data: mentorsData, isLoading } = useInstituteMentors({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch || undefined,
    mentor: typeof mentorFilter === "string" && mentorFilter.trim() ? mentorFilter.trim() : undefined,
    cohortId: typeof cohortFilter === "string" && cohortFilter !== "__all__" ? cohortFilter : undefined,
    status: typeof statusFilter === "string" && statusFilter !== "__all__" ? statusFilter : undefined,
    dateFrom: dateFilter?.from ? formatLocalDate(dateFilter.from) : undefined,
    dateTo: dateFilter?.to ? formatLocalDate(dateFilter.to) : undefined,
  });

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
