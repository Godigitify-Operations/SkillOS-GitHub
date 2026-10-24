/**
 * Query shapes shared by every list endpoint.
 *
 * Mirrors SkillOS.Domain/Common/SearchQuery.cs, which every list query inherits from. A feature
 * extends `ListQueryParams` with its own filters rather than redeclaring these fields.
 */

export type SortDirection = "asc" | "desc";

export interface ListQueryParams {
  /** 1-based. Defaults to 1 server-side. */
  page?: number;
  /** Defaults to 10 server-side. Validators cap this — SearchQueryValidatorBase rejects oversized pages with a 400. */
  pageSize?: number;
  /** Free-text search; which columns it covers is decided per handler. */
  search?: string;
  /**
   * Handlers switch on a fixed set of lowercase names and silently fall back to a default sort for
   * anything else — an unknown value is not an error, just an ignored one. Features narrow this to
   * a union of the names their handler actually understands.
   */
  sortBy?: string;
  sortDirection?: SortDirection;
  /** Omit to get both. Only set it when you mean to filter. */
  isActive?: boolean;
  /** Includes soft-deleted rows. Defaults to false server-side. */
  includeDeleted?: boolean;
}

/**
 * Deliberately NOT here: a generic `filters` bag mirroring `SearchQuery.Filters`.
 *
 * Each handler reads specific keys out of that dictionary (`GetAllUsersHandler` reads exactly one,
 * `RoleId`), so an untyped bag lets a caller pass a key no handler looks at — which the API ignores
 * silently, giving an unfiltered list rather than an error. A feature declares its supported filters
 * as real fields instead (see `UsersQueryParams.roleId`) and its service maps them onto the wire
 * shape. Typed at the call site, and impossible to misspell.
 */
