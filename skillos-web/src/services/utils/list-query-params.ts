import type { ListQueryParams } from "@/services/types/common-types";

/**
 * Query-string building for the API's SearchQuery contract.
 *
 * There is no axios here to serialize params, so this is the one place that decides how a params
 * object becomes a URL. Two rules matter:
 *
 *  - Standard query keys are PascalCase, matching the C# property names.
 *  - A nested object is bracket-encoded (`Filters[RoleId]=...`) for `SearchQuery.Filters`.
 *    Some list endpoints also promote flat unknown keys such as `isPublished` into filters.
 */

export type QueryParamPrimitive = string | number | boolean | null | undefined;

/** One level of nesting is supported — enough for `Filters`, which is all the API binds. */
export type QueryParams = Record<
  string,
  QueryParamPrimitive | QueryParamPrimitive[] | Record<string, QueryParamPrimitive> | undefined
>;

function isEmpty(value: QueryParamPrimitive): boolean {
  return value === undefined || value === null || value === "";
}

function isNestedRecord(value: unknown): value is Record<string, QueryParamPrimitive> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Serializes a params object into `?a=1&b=2`, or `""` when nothing survives.
 *
 * Empty strings, null and undefined are dropped rather than sent as blanks — `?Search=` would make
 * the API filter on an empty string instead of not filtering at all. Arrays repeat the key
 * (`?Ids=1&Ids=2`), which is what ASP.NET model binding expects for a collection.
 */
export function buildQueryString(params?: QueryParams): string {
  if (!params) return "";

  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      for (const item of value) {
        if (!isEmpty(item)) search.append(key, String(item));
      }
      continue;
    }

    if (isNestedRecord(value)) {
      for (const [nestedKey, nestedValue] of Object.entries(value)) {
        if (!isEmpty(nestedValue)) search.append(`${key}[${nestedKey}]`, String(nestedValue));
      }
      continue;
    }

    if (!isEmpty(value)) search.append(key, String(value));
  }

  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Maps the camelCase `ListQueryParams` a feature works with onto the PascalCase keys SearchQuery
 * binds. A feature's own params go through `extra`, already using their wire names.
 *
 * Call this from a feature's API function, never from a component:
 *
 *   http.get(API_PATH.INSTITUTE_COURSES.LIST, toListQueryParams(params, { Semester: semester }), signal)
 */
export function toListQueryParams(params: ListQueryParams = {}, extra: QueryParams = {}): QueryParams {
  return {
    Page: params.page,
    PageSize: params.pageSize,
    Search: params.search,
    SortBy: params.sortBy,
    SortDirection: params.sortDirection,
    IsActive: params.isActive,
    IncludeDeleted: params.includeDeleted,
    ...extra,
  };
}
