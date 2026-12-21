"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Filter,
  GraduationCap,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import type { ColumnDef, ColumnFiltersState, OnChangeFn, SortingState } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  DataTable,
  DataTableColumnHeader,
  type ColumnFilterConfig,
} from "@/components/ui/data-table";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { StatusPill } from "@/components/shared/status-pill";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/auth/use-session";
import {
  ADMIN_PROGRAMMES_PATH,
  INSTITUTE_PROGRAMMES_PATH,
} from "@/lib/routes";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { getErrorMessage } from "@/services/errors";
import type { ProgrammeTableRowDto } from "@/services/programmes-api";
import {
  MenuType,
  PermissionType,
} from "@/services/types/enums";
import {
  useDeleteProgramme,
  useProgrammeLookups,
  useProgrammesTable,
} from "../hooks/use-programmes";
import {
  getEducationLevelLabel,
  getProgrammeStatusMeta,
  PROGRAMME_STATUS_OPTIONS,
} from "../lib/programme-labels";
import { ProgrammeFormModal } from "./programme-form-modal";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const DEFAULT_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
const MIN_SEARCH_LENGTH = 2;

export function ProgrammesTablePage() {
  const router = useRouter();
  const pathname = usePathname();
  const basePath = pathname.startsWith(ADMIN_PROGRAMMES_PATH)
    ? ADMIN_PROGRAMMES_PATH
    : INSTITUTE_PROGRAMMES_PATH;

  const { can } = useSession();
  const canAdd = can(MenuType.InstituteProgrammes, PermissionType.Add);
  const canEdit = can(MenuType.InstituteProgrammes, PermissionType.Edit);
  const canDelete = can(MenuType.InstituteProgrammes, PermissionType.Delete);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const universityFilter = columnFilters.find((f) => f.id === "universityName")?.value;
  const universityId =
    typeof universityFilter === "string" && universityFilter !== "__all__" && universityFilter
      ? universityFilter
      : undefined;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProgramme, setEditingProgramme] =
    useState<ProgrammeTableRowDto | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<ProgrammeTableRowDto | null>(null);

  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const effectiveSearch =
    debouncedSearch.length >= MIN_SEARCH_LENGTH ? debouncedSearch : undefined;
  const activeSort = sorting[0];

  const queryParams = useMemo(
    () => ({
      search: effectiveSearch,
      universityId,
      sortBy: activeSort?.id,
      sortDirection: activeSort
        ? activeSort.desc
          ? ("desc" as const)
          : ("asc" as const)
        : undefined,
      page,
      pageSize,
    }),
    [effectiveSearch, universityId, activeSort, page, pageSize],
  );

  const { data, isLoading, isError, isFetching, error } =
    useProgrammesTable(queryParams);
  const { data: lookups } = useProgrammeLookups();
  const deleteMutation = useDeleteProgramme();

  const hrefForPage = useCallback(
    (p: number) => `${basePath}?page=${p}`,
    [basePath],
  );

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    setSorting(next);
    setPage(1);
  };

  const handleColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next = typeof updater === "function" ? updater(columnFilters) : updater;
    setColumnFilters(next);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setColumnFilters([]);
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || columnFilters.length > 0);

  const openAddModal = () => {
    setEditingProgramme(null);
    setModalOpen(true);
  };

  const openEditModal = (row: ProgrammeTableRowDto) => {
    setEditingProgramme(row);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success("Programme deleted successfully.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete programme."));
    }
  };

  const columns: ColumnDef<ProgrammeTableRowDto>[] = useMemo(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Programme" />
        ),
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="flex min-w-[240px] items-center gap-3 py-1">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <GraduationCap aria-hidden="true" className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{p.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {p.code && (
                    <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-brand">
                      {p.code}
                    </span>
                  )}
                  {p.degreeAwarded && <span className="truncate">{p.degreeAwarded}</span>}
                </div>
              </div>
            </div>
          );
        },
      },
      ...(lookups?.isSuperAdmin
        ? [
          {
            id: "universityName",
            accessorKey: "universityId",
            filterFn: "equalsString",
            header: "University",
            enableSorting: false,
            enableColumnFilter: true,
            cell: ({ row }) => (
              <span className="inline-flex items-center rounded-full border border-border/70 bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground">
                {row.original.universityName || "—"}
              </span>
            ),
          } satisfies ColumnDef<ProgrammeTableRowDto>,
        ]
        : []),
      {
        id: "educationLevel",
        accessorFn: (row) => getEducationLevelLabel(row.educationLevel),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Level" />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-foreground">
            {getEducationLevelLabel(row.original.educationLevel)}
          </span>
        ),
      },
      {
        id: "durationYears",
        accessorFn: (row) =>
          row.durationYears !== null && row.durationYears !== undefined
            ? `${row.durationYears} ${row.durationYears === 1 ? "yr" : "yrs"}`
            : "",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Duration" />
        ),
        cell: ({ row }) => {
          const d = row.original.durationYears;
          return (
            <span className="text-sm text-foreground">
              {d !== null && d !== undefined
                ? `${d} ${d === 1 ? "yr" : "yrs"}`
                : "—"}
            </span>
          );
        },
      },
      {
        id: "coursesCount",
        header: "Courses",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft/60 px-2.5 py-1 text-xs font-semibold text-brand tabular-nums">
            <BookOpen aria-hidden="true" className="size-3.5" />
            {row.original.coursesCount}
          </span>
        ),
      },
      {
        id: "status",
        accessorFn: (row) => String(row.status),
        filterFn: "equalsString",
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Status" />
        ),
        cell: ({ row }) => {
          const meta = getProgrammeStatusMeta(row.original.status);
          return <StatusPill tone={meta.tone} label={meta.label} />;
        },
      },
      ...(canEdit || canDelete
        ? [
          {
            id: "actions",
            header: () => <span className="sr-only">Actions</span>,
            enableSorting: false,
            cell: ({ row }) => {
              const p = row.original;
              return (
                <div className="flex items-center justify-end gap-1">
                  {canEdit && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(p);
                      }}
                      aria-label={`Edit ${p.name}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(p);
                      }}
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              );
            },
          } satisfies ColumnDef<ProgrammeTableRowDto>,
        ]
        : []),
    ],
    [lookups?.isSuperAdmin, canEdit, canDelete],
  );

  const columnFilterConfig = useMemo<Record<string, ColumnFilterConfig>>(
    () => ({
      universityName: {
        type: "select",
        options: (lookups?.universities ?? []).map((u) => ({
          label: u.name,
          value: u.id,
        })),
        placeholder: "All Universities",
      },
      status: {
        type: "select",
        options: PROGRAMME_STATUS_OPTIONS.map((o) => ({
          label: o.label,
          value: String(o.value),
        })),
        placeholder: "All Status",
      },
    }),
    [lookups?.universities],
  );

  const items = data?.items ?? [];

  const toolbarActions = (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[280px] flex-1 sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, code, or degree..."
          className="h-9 rounded-md pl-9"
        />
      </div>

      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          onClick={resetFilters}
          className="h-9 gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Programmes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage degree programmes, academic levels, and curriculum structure.
          </p>
        </div>

        {canAdd && (
          <Button
            type="button"
            onClick={openAddModal}
            className="h-10 gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white shadow-xs hover:bg-brand-hover"
          >
            <Plus className="size-4" />
            Add Programme
          </Button>
        )}
      </div>

      {isError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center shadow-2xs">
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Filter className="size-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            Failed to load programmes
          </h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {getErrorMessage(error, "Unable to load programmes.")}
          </p>
          <Button
            variant="outline"
            onClick={resetFilters}
            className="mt-4 h-9 rounded-xl px-4 text-sm font-medium"
          >
            Try Again
          </Button>
        </div>
      ) : (
        <DataTable
          key={pageSize}
          columns={columns}
          data={items}
          isLoading={isLoading}
          columnFilterConfig={columnFilterConfig}
          showToolbar={true}
          showToolbarSearch={false}
          toolbarActions={toolbarActions}
          showPagination={false}
          pageSize={pageSize}
          manualSorting={true}
          state={{ sorting, columnFilters }}
          onSortingChange={handleSortingChange}
          onColumnFiltersChange={handleColumnFiltersChange}
          enableDensity={true}
          defaultDensity="comfortable"
          enableExport={true}
          exportFilename="programmes.csv"
          emptyStateEntityName="programmes"
          emptyStateHeading="No programmes found"
          emptyStateDescription={
            hasActiveFilters
              ? "No programmes match your active search or filters."
              : "No programmes have been created for your institute yet."
          }
          emptyStateActionLabel={
            hasActiveFilters ? "Reset Filters" : canAdd ? "Add Programme" : undefined
          }
          onEmptyStateAction={
            hasActiveFilters ? resetFilters : canAdd ? openAddModal : undefined
          }
          onRowClick={(row) => router.push(`${basePath}/${encodeURIComponent(String(row.id))}`)}
          className="rounded-2xl shadow-2xs"
        />
      )}

      {data && data.totalPages > 1 && (
        <PaginationBar
          ariaLabel="Programmes pagination"
          page={data.page}
          totalPages={data.totalPages}
          pageSize={pageSize}
          pageSizeOptions={[...PAGE_SIZE_OPTIONS]}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          hrefForPage={hrefForPage}
          busy={isFetching}
        />
      )}

      <ProgrammeFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        programme={editingProgramme}
        lookups={lookups}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        variant="danger"
        title="Delete Programme"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : undefined
        }
        confirmText="Delete"
        loading={deleteMutation.isPending}
        closeOnConfirm={false}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
