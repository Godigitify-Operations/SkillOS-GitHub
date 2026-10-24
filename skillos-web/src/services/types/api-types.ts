/**
 * The response envelope shared by every SkillOS endpoint.
 *
 * The API serializes camelCase (FastEndpoints defaults to JsonSerializerDefaults.Web and the host
 * never overrides PropertyNamingPolicy). The snake_case in the backend is database-only and never
 * reaches the wire. Enums serialize as INTEGERS — no JsonStringEnumConverter is registered.
 *
 * Mirrors SkillOS.Api/Shared/Response/ResponseHandler.cs: every success path wraps the payload
 * in ApiResponse<T> (or answers 204 with no body at all), and every failure path answers
 * ApiErrorResponse. Keep these two files in step.
 */

/** One error entry from ApiErrorResponse. `errorCode` is the key in Api/Resources/ErrorMessages.resx. */
export interface ApiErrorItem {
  errorCode: string;
  propertyName: string;
  errorMessage: string;
  attemptedValue: unknown;
}

/** Success envelope. `statusCode` is a number, not a string. */
export interface ApiResponse<TData = unknown> {
  statusCode: number;
  message: string;
  /** `undefined` for 204 responses, which carry no body — see apiClient's synthesized envelope. */
  data: TData;
  timestamp: string;
}

/**
 * Failure envelope — the ONLY one the API emits, for handler failures, request validation and the
 * auth pre-processor's 401/403 alike. Pinned by ErrorResponseContractTests on the backend.
 * Nothing should read this directly; go through `parseApiError`, which also covers the responses
 * that don't come from the API at all.
 */
export interface ApiErrorResponse {
  statusCode?: number;
  message?: string;
  errors?: ApiErrorItem[];
  timestamp?: string;
}

// ---------------------------------------------------------------------------
// Status-specific aliases. Same shape; the name documents which one an endpoint returns, so a
// caller can tell at the signature whether there is a payload to read.
// ---------------------------------------------------------------------------

/** 200 — ProcessErrorOrOk. */
export type ApiOkResponse<TData = unknown> = ApiResponse<TData>;

/** 201 — ProcessErrorOrCreated. `data` is usually the new row's Guid. */
export type ApiCreatedResponse<TData = unknown> = ApiResponse<TData>;

/** 204 — ProcessErrorOrNoContent. There is no body; `data` is `undefined`. */
export type ApiNoContentResponse = ApiResponse<undefined>;

/** 202 — ProcessErrorOrAccepted. */
export type ApiAcceptedResponse = ApiResponse<undefined>;

// ---------------------------------------------------------------------------
// Paging
// ---------------------------------------------------------------------------

/** Mirrors SkillOS.Domain/Common/PagedResult.cs — the last three are computed server-side. */
export interface PagedResult<TItem> {
  totalCount: number;
  items: TItem[];
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/** What every list endpoint returns: a paged result inside the success envelope. */
export type ApiPagedResponse<TItem> = ApiOkResponse<PagedResult<TItem>>;

/**
 * Status codes come from the `http-status-codes` package — `import { StatusCodes } from
 * "http-status-codes"`. Don't add a local enum: axios's `HttpStatusCode` isn't available here (this
 * app uses fetch), and Node's `http.STATUS_CODES` is server-only and would break the client bundle.
 */
