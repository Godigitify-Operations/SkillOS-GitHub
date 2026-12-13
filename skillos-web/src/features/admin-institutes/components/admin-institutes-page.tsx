"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Building2, Mail, Plus, Search, UserCheck } from "lucide-react";
import { FilterChip } from "@/components/shared/filter-chip";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { StatTile } from "@/components/shared/stat-tile";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const ADMIN_STATUS_OPTIONS: { value: AdminStatusFilter; label: string }[] = [
  { value: "active", label: "Active admin" },
  { value: "pending", label: "Invite pending" },
  { value: "none", label: "No admin yet" },
];

/** The single-choice filters reuse the multi-select chip: picking a value replaces it, picking it again clears it. */
function toggleSingle<T extends string>(current: T | undefined, value: T): T | undefined {
  return current === value ? undefined : value;
}

/** `/admin/institutes` — the super admin's partner network. */
export function AdminInstitutesPage({ initial }: { initial: InstitutesListState }) {
  const { can } = useSession();
  const canAdd = can(MenuType.ManageInstitutes, PermissionType.Add);

  const [search, setSearch] = useState(initial.search);
  const [state, setState] = useState(initial.state);
  const [adminStatus, setAdminStatus] = useState(initial.adminStatus);
  const [page, setPage] = useState(initial.page);
  const [pageSize, setPageSize] = useState(initial.pageSize);

  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const params = { search: debouncedSearch || undefined, state, adminStatus, page, pageSize };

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
  const hasFilters = Boolean(search || state || adminStatus);
  const resetFilters = () => {
    setSearch("");
    setState(undefined);
    setAdminStatus(undefined);
    setPage(1);
  };

  const columns = useMemo<ColumnDef<AdminInstituteListItemDto>[]>(() => [
    {
      id: "institute",
      header: "Institute",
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
      header: "Code",
      cell: ({ row }) => <span className="font-mono text-sm">{row.original.code ?? "—"}</span>,
    },
    {
      id: "location",
      header: "Location",
      cell: ({ row }) => (
        <span className="text-sm">{[row.original.city, row.original.state].filter(Boolean).join(", ")}</span>
      ),
    },
    {
      id: "admin",
      header: "Institute admin",
      cell: ({ row }) => (
        <InstituteAdminSummaryPill activeAdmins={row.original.activeAdmins} pendingInvites={row.original.pendingInvites} />
      ),
    },
    {
      id: "students",
      header: "Students",
      cell: ({ row }) => <span className="text-sm tabular-nums">{row.original.studentsCount.toLocaleString()}</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const i = row.original;
        const noAdmin = i.activeAdmins === 0 && i.pendingInvites === 0;
        return (
          <Link href={adminInstitutePath(i.id)} className="text-sm font-semibold text-brand hover:underline"
            aria-label={`${noAdmin ? "Invite an admin for" : "View"} ${i.name}`}>
            {noAdmin ? "Invite" : "View"}
          </Link>
        );
      },
    },
  ], []);

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by name, code or city"
          aria-label="Search institutes"
          className="h-9 rounded-xl pl-9"
        />
      </div>
      <FilterChip
        label="State"
        searchable
        options={(states.data ?? []).map((s) => ({ value: s, label: s }))}
        selected={state ? [state] : []}
        onToggle={(value) => { setState((cur) => toggleSingle(cur, value)); setPage(1); }}
      />
      <FilterChip
        label="Admin status"
        options={ADMIN_STATUS_OPTIONS}
        selected={adminStatus ? [adminStatus] : []}
        onToggle={(value) => { setAdminStatus((cur) => toggleSingle(cur, value as AdminStatusFilter)); setPage(1); }}
      />
    </div>
  );

  const s = stats.data;
  const statValue = (n: number | undefined) => (stats.isLoading ? "…" : (n ?? 0).toLocaleString());

  return (
    <div className="flex flex-col gap-6 pt-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Institutes</h1>
            <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
              Partner network
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboard partner institutes and invite the admins who run them on SkillOS.
          </p>
        </div>
        {canAdd && (
          <Button nativeButton={false} render={<Link href={ADMIN_NEW_INSTITUTE_PATH} />}>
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
          showToolbar
          showToolbarSearch={false}
          toolbarActions={toolbar}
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
