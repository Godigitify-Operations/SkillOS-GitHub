import { ADMIN_INSTITUTES_PATH } from "@/lib/routes";
import type { AdminStatusFilter } from "@/services/admin-institutes-api";

/**
 * The Institutes list's filters and page, as they live in the URL. The route's Server Component parses
 * them so a shared or new-tab link opens on the same page and filters, and the client builds every
 * page link from the same function, so the two can't disagree about a parameter name.
 */
export interface InstitutesListState {
  search: string;
  state?: string;
  adminStatus?: AdminStatusFilter;
  page: number;
  pageSize: number;
}

export const INSTITUTES_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
export const DEFAULT_INSTITUTES_PAGE_SIZE = 20;

const ADMIN_STATUSES: readonly AdminStatusFilter[] = ["active", "pending", "none"];

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim() || undefined;
}

export function parseInstitutesListParams(params: RawParams): InstitutesListState {
  const page = Number(first(params.page));
  const pageSize = Number(first(params.pageSize));
  const adminStatus = first(params.adminStatus);
  return {
    search: first(params.search) ?? "",
    state: first(params.state),
    adminStatus: ADMIN_STATUSES.includes(adminStatus as AdminStatusFilter) ? (adminStatus as AdminStatusFilter) : undefined,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: (INSTITUTES_PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize) ? pageSize : DEFAULT_INSTITUTES_PAGE_SIZE,
  };
}

/** `/admin/institutes?…` for a given state. Defaults are left out so the plain list has a plain URL. */
export function institutesListHref(state: InstitutesListState): string {
  const query = new URLSearchParams();
  if (state.search.trim()) query.set("search", state.search.trim());
  if (state.state) query.set("state", state.state);
  if (state.adminStatus) query.set("adminStatus", state.adminStatus);
  if (state.page > 1) query.set("page", String(state.page));
  if (state.pageSize !== DEFAULT_INSTITUTES_PAGE_SIZE) query.set("pageSize", String(state.pageSize));
  const qs = query.toString();
  return qs ? `${ADMIN_INSTITUTES_PATH}?${qs}` : ADMIN_INSTITUTES_PATH;
}
