import { ADMIN_SUBMISSIONS_PATH, INSTITUTE_SUBMISSIONS_PATH, MENTOR_SUBMISSIONS_PATH } from "@/lib/routes";
import type {
  GetInstituteSubmissionsParams,
  InstituteSubmissionSortDirection,
  InstituteSubmissionStatus,
  InstituteSubmissionWorkItemType,
} from "@/services/types/institute-submissions";

export const STATUS_STYLES: Record<InstituteSubmissionStatus, string> = {
  Submitted: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Graded: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export function formatUtcDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatFileSize(bytes: number | null | undefined): string | null {
  if (bytes == null || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getInitials(name: string | null | undefined): string {
  if (!name?.trim()) return "LR";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isValidGuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export interface ListUrlState {
  cohortId?: string;
  programmeCourseId?: string;
  contestId?: string;
  workItemId?: string;
  status?: InstituteSubmissionStatus;
  workItemType?: InstituteSubmissionWorkItemType;
  search: string;
  studentSearch: string;
  workItemSearch: string;
  submittedFrom?: string;
  submittedTo?: string;
  sortDirection: InstituteSubmissionSortDirection;
  sortBy: "lastSubmittedAt" | "learnerName" | "score";
  page: number;
  pageSize: number;
}

const VALID_STATUSES = new Set<InstituteSubmissionStatus>(["Submitted", "Graded"]);
const VALID_TYPES = new Set<InstituteSubmissionWorkItemType>(["Lab", "Assignment"]);
const VALID_PAGE_SIZES = new Set([10, 20, 50]);

export function parseListSearchParams(searchParams: URLSearchParams): ListUrlState {
  const rawCohort = searchParams.get("cohortId") ?? undefined;
  const rawCourse = searchParams.get("programmeCourseId") ?? undefined;
  const rawContest = searchParams.get("contestId") ?? undefined;
  const rawWorkItem = searchParams.get("workItemId") ?? undefined;
  const rawStatus = searchParams.get("status") as InstituteSubmissionStatus | null;
  const rawType = searchParams.get("workItemType") as InstituteSubmissionWorkItemType | null;
  const rawFrom = searchParams.get("submittedFrom") ?? undefined;
  const rawTo = searchParams.get("submittedTo") ?? undefined;
  const rawSort = searchParams.get("sortDirection");
  const rawSortBy = searchParams.get("sortBy");
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawPageSize = Number(searchParams.get("pageSize") ?? "20");

  return {
    cohortId: rawCohort && isValidGuid(rawCohort) ? rawCohort : undefined,
    programmeCourseId: rawCourse && isValidGuid(rawCourse) ? rawCourse : undefined,
    contestId: rawContest && isValidGuid(rawContest) ? rawContest : undefined,
    workItemId: rawWorkItem && isValidGuid(rawWorkItem) ? rawWorkItem : undefined,
    status: rawStatus && VALID_STATUSES.has(rawStatus) ? rawStatus : undefined,
    workItemType: rawType && VALID_TYPES.has(rawType) ? rawType : undefined,
    search: searchParams.get("search") ?? "",
    studentSearch: searchParams.get("studentSearch") ?? "",
    workItemSearch: searchParams.get("workItemSearch") ?? "",
    submittedFrom: rawFrom && !Number.isNaN(Date.parse(rawFrom)) ? rawFrom : undefined,
    submittedTo: rawTo && !Number.isNaN(Date.parse(rawTo)) ? rawTo : undefined,
    sortDirection: rawSort === "asc" ? "asc" : "desc",
    sortBy: rawSortBy === "learnerName" || rawSortBy === "score" ? rawSortBy : "lastSubmittedAt",
    page: Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1,
    pageSize: VALID_PAGE_SIZES.has(rawPageSize) ? rawPageSize : 20,
  };
}

export function buildListQueryString(state: Partial<ListUrlState>): string {
  const params = new URLSearchParams();
  if (state.cohortId) params.set("cohortId", state.cohortId);
  if (state.programmeCourseId) params.set("programmeCourseId", state.programmeCourseId);
  if (state.contestId) params.set("contestId", state.contestId);
  if (state.workItemId) params.set("workItemId", state.workItemId);
  if (state.status) params.set("status", state.status);
  if (state.workItemType) params.set("workItemType", state.workItemType);
  if (state.search?.trim()) params.set("search", state.search.trim());
  if (state.studentSearch?.trim()) params.set("studentSearch", state.studentSearch.trim());
  if (state.workItemSearch?.trim()) params.set("workItemSearch", state.workItemSearch.trim());
  if (state.submittedFrom) params.set("submittedFrom", state.submittedFrom);
  if (state.submittedTo) params.set("submittedTo", state.submittedTo);
  if (state.sortDirection && state.sortDirection !== "desc") {
    params.set("sortDirection", state.sortDirection);
  }
  if (state.sortBy && state.sortBy !== "lastSubmittedAt") params.set("sortBy", state.sortBy);
  if (state.page && state.page > 1) params.set("page", String(state.page));
  if (state.pageSize && state.pageSize !== 20) params.set("pageSize", String(state.pageSize));
  return params.toString();
}

export function toListApiParams(state: ListUrlState, debouncedSearch: string): GetInstituteSubmissionsParams {
  return {
    cohortId: state.cohortId,
    programmeCourseId: state.programmeCourseId,
    contestId: state.contestId,
    workItemId: state.workItemId,
    status: state.status,
    workItemType: state.workItemType,
    search: debouncedSearch.trim() || undefined,
    studentSearch: state.studentSearch.trim() || undefined,
    workItemSearch: state.workItemSearch.trim() || undefined,
    submittedFrom: state.submittedFrom,
    submittedTo: state.submittedTo,
    sortBy: state.sortBy,
    sortDirection: state.sortDirection,
    page: state.page,
    pageSize: state.pageSize,
  };
}

export function validateSafeReturnPath(raw: string | null | undefined): string {
  if (!raw) return INSTITUTE_SUBMISSIONS_PATH;
  const trimmed = raw.trim();
  if ([INSTITUTE_SUBMISSIONS_PATH, ADMIN_SUBMISSIONS_PATH, MENTOR_SUBMISSIONS_PATH].some(path => trimmed === path || trimmed.startsWith(`${path}?`))) {
    return trimmed;
  }
  return INSTITUTE_SUBMISSIONS_PATH;
}
