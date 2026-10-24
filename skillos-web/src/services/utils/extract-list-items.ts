import type { ApiResponse, PagedResult } from "@/services/types/api-types";

/**
 * Unwrapping helpers.
 *
 * The service layer returns the whole envelope, so a caller can read `message`/`statusCode` when it
 * matters. Most callers only want the payload — these do that in one place instead of `.data?.` at
 * every call site.
 */

/** The payload of a success envelope. */
export function unwrap<TData>(response: ApiResponse<TData>): TData {
  return response.data;
}

/**
 * The rows of a paged response, or `[]` when the response is still loading or came back empty.
 * Safe to call with `undefined`, which is what TanStack Query hands you before the first fetch
 * resolves.
 */
export function extractListItems<TItem>(response: ApiResponse<PagedResult<TItem>> | undefined): TItem[] {
  return response?.data?.items ?? [];
}

/** The empty page an unresolved query can render against, so components don't branch on undefined. */
export const EMPTY_PAGE: PagedResult<never> = {
  totalCount: 0,
  items: [],
  page: 1,
  pageSize: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

/** The paged result, or an empty page when there is nothing yet. */
export function extractPage<TItem>(response: ApiResponse<PagedResult<TItem>> | undefined): PagedResult<TItem> {
  return response?.data ?? (EMPTY_PAGE as PagedResult<TItem>);
}
