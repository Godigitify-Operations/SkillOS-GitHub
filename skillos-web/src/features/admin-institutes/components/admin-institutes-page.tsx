"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef, ColumnFiltersState, OnChangeFn } from "@tanstack/react-table";
import { Building2, Mail, Plus, UserCheck } from "lucide-react";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { StatTile } from "@/components/shared/stat-tile";
import { DataTable, type ColumnFilterConfig } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { useStateOptions } from "@/features/account/data/queries";
import { useSession } from "@/lib/auth/use-session";
import { formatDisplayDate } from "@/lib/date-format";
import { ADMIN_NEW_INSTITUTE_PATH, adminInstitutePath } from "@/lib/routes";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { getErrorMessage } from "@/services/errors";
import type { AdminInstituteListItemDto, AdminStatusFilter } from "@/services/admin-institutes-api";
import { MenuType, PermissionType } from "@/services/types/enums";
import { INSTITUTES_PAGE_SIZE_OPTIONS, institutesListHref, type InstitutesListState } from "../data/list-params";
import { useAdminInstitutes, useAdminInstitutesStats } from "../data/queries";
import { InstituteAdminSummaryPill } from "./institute-admin-status-pills";
import { InstituteLogo } from "./institute-logo";

function buildInitialColumnFilters(initial: InstitutesListState): ColumnFiltersState {
  const filters: ColumnFiltersState = [];
  if (initial.state) filters.push({ id: "location", value: initial.state });
  if (initial.adminStatus) filters.push({ id: "admin", value: initial.adminStatus });
  return filters;
}

/** `/admin/institutes` — the super admin's partner network. */
export function AdminInstitutesPage({ initial }: { initial: InstitutesListState }) {
  const { can } = useSession();
  const canAdd = can(MenuType.ManageInstitutes, PermissionType.Add);

  const [search, setSearch] = useState(initial.search);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(() => buildInitialColumnFilters(initial));
  const [page, setPage] = useState(initial.page);
  const [pageSize, setPageSize] = useState(initial.pageSize);

  const nameRaw = columnFilters.find((f) => f.id === "institute")?.value;
  const codeRaw = columnFilters.find((f) => f.id === "code")?.value;
  const stateRaw = columnFilters.find((f) => f.id === "location")?.value;
  const adminStatusRaw = columnFilters.find((f) => f.id === "admin")?.value;
  const studentsRaw = columnFilters.find((f) => f.id === "students")?.value as [number?, number?] | undefined;

  const state = typeof stateRaw === "string" && stateRaw !== "__all__" ? stateRaw : undefined;
  const adminStatus =
    typeof adminStatusRaw === "string" && adminStatusRaw !== "__all__"
      ? (adminStatusRaw as AdminStatusFilter)
      : undefined;

  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const debouncedName = useDebouncedValue(typeof nameRaw === "string" ? nameRaw.trim() : "", 300);
  const debouncedCode = useDebouncedValue(typeof codeRaw === "string" ? codeRaw.trim() : "", 300);

  const minStudents = Array.isArray(studentsRaw) && typeof studentsRaw[0] === "number" ? studentsRaw[0] : undefined;
  const maxStudents = Array.isArray(studentsRaw) && typeof studentsRaw[1] === "number" ? studentsRaw[1] : undefined;

  const params = {
    search: debouncedSearch || undefined,
    name: debouncedName || undefined,
    code: debouncedCode || undefined,
    state,
    adminStatus,
    minStudents,
    maxStudents,
    page,
    pageSize,
  };

  const stats = useAdminInstitutesStats();
  const list = useAdminInstitutes(params);
  const states = useStateOptions();

  // The URL carries the filters and page (debounced search, so typing doesn't rewrite it per key):
  // page links keep them, and a reload or shared link reopens the same view.
  const hrefForPage = useCallback(
    (p: number) => institutesListHref({ search: debouncedSearch, state, adminStatus, page: p, pageSize }),
    [debouncedSearch, state, adminStatus, pageSize],
  );
  const currentHref = hrefForPage(page);
  useEffect(() => {
    if (`${window.location.pathname}${window.location.search}` !== currentHref) {
      window.history.replaceState(null, "", currentHref);
    }
  }, [currentHref]);

  const handleGlobalFilterChange: OnChangeFn<string> = useCallback((updater) => {
    setSearch((prev) => (typeof updater === "function" ? updater(prev) : updater));
    setPage(1);
  }, []);

  const handleColumnFiltersChange: OnChangeFn<ColumnFiltersState> = useCallback((updater) => {
    setColumnFilters((prev) => (typeof updater === "function" ? updater(prev) : updater));
    setPage(1);
  }, []);

  const hasFilters = Boolean(search || columnFilters.length > 0);
  const resetFilters = () => {
    setSearch("");
    setColumnFilters([]);
    setPage(1);
  };

  const columns = useMemo<ColumnDef<AdminInstituteListItemDto>[]>(() => [
    {
      id: "institute",
      accessorKey: "name",
      header: "Institute",
      enableColumnFilter: true,
      cell: ({ row }) => {
        const i = row.original;
        return (
          <div className="flex min-w-[220px] items-center gap-3">
            <InstituteLogo name={i.name} logoUrl={i.logoUrl} />
            <div className="min-w-0">
              <Link href={adminInstitutePath(i.id)} className="block truncate text-sm font-semibold text-foreground hover:underline">
                {i.name}
              </Link>
              <span className="text-xs text-muted-foreground">Added {formatDisplayDate(i.createdAt)}</span>
            </div>
          </div>
        );
      },
    },
    {
      id: "code",
      accessorKey: "code",
      header: "Code",
      enableColumnFilter: true,
      cell: ({ row }) =>
        row.original.code ? (
          <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-xs font-semibold text-brand">
            {row.original.code}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        ),
    },
    {
      id: "location",
      accessorKey: "state",
      header: "Location",
      enableColumnFilter: true,
      cell: ({ row }) => (
        <span className="text-sm">{[row.original.city, row.original.state].filter(Boolean).join(", ")}</span>
      ),
    },
    {
      id: "admin",
      accessorFn: (row) => (row.activeAdmins > 0 ? "active" : row.pendingInvites > 0 ? "pending" : "none"),
      header: "Institute admin",
      enableColumnFilter: true,
      cell: ({ row }) => (
        <InstituteAdminSummaryPill activeAdmins={row.original.activeAdmins} pendingInvites={row.original.pendingInvites} />
      ),
    },
    {
      id: "students",
      accessorKey: "studentsCount",
      header: () => <div className="text-center">Students</div>,
      enableColumnFilter: true,
      cell: ({ row }) => (
        <div className="text-center text-sm font-medium tabular-nums">
          {row.original.studentsCount.toLocaleString()}
        </div>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableColumnFilter: false,
      cell: ({ row }) => {
        const i = row.original;
        const noAdmin = i.activeAdmins === 0 && i.pendingInvites === 0;
        return (
          <div className="flex justify-end">
            <Link
              href={adminInstitutePath(i.id)}
              aria-label={`${noAdmin ? "Invite an admin for" : "View"} ${i.name}`}
              className={
                noAdmin
                  ? "inline-flex h-8 items-center rounded-full border border-brand/25 bg-brand-soft px-3.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                  : "inline-flex h-8 items-center rounded-full border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
              }
            >
              {noAdmin ? "Invite" : "View"}
            </Link>
          </div>
        );
      },
    },
  ], []);

  const columnFilterConfig: Record<string, ColumnFilterConfig> = useMemo(
    () => ({
      institute: {
        type: "text",
        placeholder: "Filter institute...",
      },
      code: {
        type: "text",
        placeholder: "Filter code...",
      },
      location: {
        type: "select",
        options: (states.data ?? []).map((s) => ({ label: s, value: s })),
        placeholder: "All States",
      },
      admin: {
        type: "select",
        options: [
          { label: "Active admin", value: "active" },
          { label: "Invite pending", value: "pending" },
          { label: "No admin yet", value: "none" },
        ],
        placeholder: "All Statuses",
      },
      students: {
        type: "number",
        placeholder: "Min - Max",
      },
    }),
    [states.data],
  );

  const s = stats.data;
  const statValue = (n: number | undefined) => (stats.isLoading ? "…" : (n ?? 0).toLocaleString());

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-end gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">Institutes</h1>
            <span className="mb-0.5 rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
              Partner network
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboard partner institutes and invite the admins who run them on SkillOS.
          </p>
        </div>
        {canAdd && (
          <Button
            nativeButton={false}
            render={<Link href={ADMIN_NEW_INSTITUTE_PATH} />}
            className="h-10 rounded-full px-5 text-[15px] font-semibold"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add institute
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile icon={Building2} tone="info" value={statValue(s?.totalInstitutes)} label="Total institutes"
          hint="Partner institutions on SkillOS" />
        <StatTile icon={UserCheck} tone="positive" value={statValue(s?.activeAdmins)} label="Active admins"
          hint="Accepted invites, signed in" />
        <StatTile icon={Mail} tone="warning" value={statValue(s?.pendingInvites)} label="Pending admin invites"
          hint={s && s.invitesExpiringThisWeek > 0 ? `${s.invitesExpiringThisWeek} expire this week` : "Awaiting acceptance"} />
      </div>

      {list.isError ? (
        <QueryErrorState what="institutes" description={getErrorMessage(list.error, "")} onRetry={() => list.refetch()}
          isRetrying={list.isRefetching} />
      ) : (
        <DataTable
          columns={columns}
          data={list.data?.items ?? []}
          isLoading={list.isLoading}
          manualFiltering
          state={{ globalFilter: search, columnFilters }}
          onGlobalFilterChange={handleGlobalFilterChange}
          onColumnFiltersChange={handleColumnFiltersChange}
          showToolbar
          showToolbarSearch
          searchPlaceholder="Search by name, code or city"
          enableColumnFilters
          initialShowColumnFilters
          columnFilterConfig={columnFilterConfig}
          showPagination={false}
          pageSize={pageSize}
          emptyStateEntityName="institutes"
          emptyStateHeading="No institutes found"
          emptyStateDescription={hasFilters
            ? "No institutes match your search or filters."
            : "Add your first partner institute to get started."}
          emptyStateActionLabel={hasFilters ? "Reset filters" : undefined}
          onEmptyStateAction={hasFilters ? resetFilters : undefined}
          className="rounded-2xl shadow-2xs"
        />
      )}

      {list.data && list.data.totalPages > 1 && (
        <PaginationBar
          ariaLabel="Institutes pagination"
          page={list.data.page}
          totalPages={list.data.totalPages}
          pageSize={pageSize}
          pageSizeOptions={INSTITUTES_PAGE_SIZE_OPTIONS}
          hrefForPage={hrefForPage}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          busy={list.isFetching}
        />
      )}
    </div>
  );
}
