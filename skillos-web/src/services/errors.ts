import { StatusCodes, getReasonPhrase } from "http-status-codes";
import type { ApiErrorItem } from "./types/api-types";

/**
 * One error type for the whole app: everything throws `ApiError`, whatever came back.
 *
 * The API has exactly one error envelope (`ApiErrorResponse`) — if that shape ever changes, this
 * file is what breaks. So no shape-sniffing here; what remains is the work no
 * HTTP client does for you: `fetch` doesn't throw on 4xx/5xx, `instanceof` needs a real `Error`, and
 * many failures produce no API body at all (a gateway's HTML 502, an empty response, offline).
 *
 * Isomorphic on purpose, so an error crossing the proxy keeps its meaning.
 */

export class ApiError extends Error {
  /** HTTP status. 0 means the request never reached a server (offline, DNS, API down). */
  readonly status: number;
  /** First error code, e.g. "USER_009" or a validation code like "VAL_001". */
  readonly code: string | null;
  readonly errors: ApiErrorItem[];
  /** Field name -> messages, built from each error's `propertyName`. Empty for non-field errors. */
  readonly fieldErrors: Record<string, string[]>;

  constructor(init: {
    status: number;
    message: string;
    code?: string | null;
    errors?: ApiErrorItem[];
    fieldErrors?: Record<string, string[]>;
  }) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code ?? null;
    this.errors = init.errors ?? [];
    this.fieldErrors = init.fieldErrors ?? {};
  }

  /** Token missing or expired — the app should re-authenticate. */
  get isUnauthorized(): boolean {
    return this.status === StatusCodes.UNAUTHORIZED;
  }

  /** Authenticated but not permitted. Re-authenticating won't help; the user needs a role grant. */
  get isForbidden(): boolean {
    return this.status === StatusCodes.FORBIDDEN;
  }

  get isNotFound(): boolean {
    return this.status === StatusCodes.NOT_FOUND;
  }

  /** A uniqueness/state conflict, e.g. USER_002 email already exists. */
  get isConflict(): boolean {
    return this.status === StatusCodes.CONFLICT;
  }

  /** Has per-field messages worth mapping onto a form. */
  get isValidation(): boolean {
    return this.status === StatusCodes.BAD_REQUEST && Object.keys(this.fieldErrors).length > 0;
  }

  /** The request never got an answer — offline, DNS, or the API is down. */
  get isNetwork(): boolean {
    return this.status === 0;
  }
}

/** ApiErrorResponse, as far as this file needs to know it. */
interface ErrorBody {
  message?: string;
  errors?: ApiErrorItem[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** `status` comes from the response, never the body — the body's `statusCode` is advisory. */
export function parseApiError(status: number, body: unknown): ApiError {
  // A gateway's HTML 502, an empty body. Only the status is meaningful.
  if (!isRecord(body)) return new ApiError({ status, message: messageForStatus(status) });

  const { message, errors } = body as ErrorBody;
  const fallback = message ?? messageForStatus(status);

  // No `errors` array means this came from one of our own route handlers, which answer `{ message, code }`.
  if (!Array.isArray(errors) || errors.length === 0) {
    const routeCode = typeof (body as { code?: unknown }).code === "string" ? (body as { code: string }).code : null;
    return new ApiError({ status, message: fallback, code: routeCode });
  }

  // `propertyName` separates a form error from a general one. It arrives camelCase (`userName`) —
  // FastEndpoints applies the JSON naming policy, NOT the PascalCase C# property name.
  const fieldErrors: Record<string, string[]> = {};
  for (const error of errors) {
    if (error.propertyName) (fieldErrors[error.propertyName] ??= []).push(error.errorMessage);
  }

  return new ApiError({
    status,
    // The specific localized message beats the envelope's generic one.
    message: errors[0].errorMessage || fallback,
    code: errors[0].errorCode,
    errors,
    fieldErrors,
  });
}

/** Only statuses a user actually sees are worded by hand; the rest get the standard reason phrase. */
const STATUS_MESSAGES: Partial<Record<number, string>> = {
  0: "Could not reach the server. Check your connection and try again.",
  [StatusCodes.BAD_REQUEST]: "The request was invalid.",
  [StatusCodes.UNAUTHORIZED]: "Your session has expired. Please sign in again.",
  [StatusCodes.FORBIDDEN]: "You don't have permission to do that.",
  [StatusCodes.CONFLICT]: "That conflicts with something that already exists.",
  [StatusCodes.INTERNAL_SERVER_ERROR]: "Something went wrong on the server.",
  [StatusCodes.SERVICE_UNAVAILABLE]: "The service is temporarily unavailable.",
};

function messageForStatus(status: number): string {
  const known = STATUS_MESSAGES[status];
  if (known) return known;
  try {
    return getReasonPhrase(status);
  } catch {
    // getReasonPhrase throws on a status it doesn't know — e.g. the API's non-standard 499.
    return `Request failed (${status}).`;
  }
}

/**
 * Error codes from SkillOS.Services/Errors/ErrorCodes.cs, for the cases worth reacting to
 * specifically rather than just showing `error.message` (which the API already localizes).
 */
export const ErrorCode = {
  UserNotFound: "USER_001",
  EmailAlreadyExists: "USER_002",
  Unauthorized: "USER_004",
  Forbidden: "USER_005",
  UserNameAlreadyExists: "USER_006",
  InvalidCredentials: "USER_009",
  AccountInactive: "USER_010",
  InvalidRefreshToken: "USER_011",
  RefreshTokenExpired: "USER_012",
  PhoneAlreadyExists: "USER_013",
  PasswordRotationRequired: "USER_014",
  InternalError: "SYS_002",

  /** The proof no longer holds — expired, spent, or for another address. Send them back to Verify. */
  VerificationNotVerified: "VERIF_006",
  /** Nothing can deliver on that channel (SMS today), so retrying loops forever. */
  VerificationChannelUnavailable: "VERIF_005",

  /** Authentication:Google is not configured. Retrying will not help — somebody has to set it. */
  GoogleNotConfigured: "EXT_001",
  /** The state did not verify: tampered with, expired, or not minted by this API. Start again. */
  GoogleInvalidState: "EXT_002",
  /** The code exchange failed — including a callback replayed against an already-spent code. */
  GoogleExchangeFailed: "EXT_003",
  /** Google itself has not verified the address, so it cannot stand in for the six-digit code. */
  GoogleEmailNotVerified: "EXT_004",

  /** Authentication:GitHub is not configured. */
  GitHubNotConfigured: "EXT_005",
  GitHubInvalidState: "EXT_006",
  GitHubExchangeFailed: "EXT_007",
  GitHubEmailNotVerified: "EXT_008",

  /** Course errors */
  CourseNotFound: "COURSE_001",
  LabCodeAlreadyExists: "COURSE_002",
  CourseModuleNotFound: "COURSE_003",
  CourseLessonNotFound: "COURSE_004",
  LabNotFound: "COURSE_005",
  LessonAlreadyHasLab: "COURSE_006",
  AssignmentNotFound: "COURSE_007",
  AssignmentCodeAlreadyExists: "COURSE_008",
  ResourceNotFound: "COURSE_009",
  CourseFileRequired: "COURSE_010",
  CourseFileEmpty: "COURSE_011",
  CourseFileTooLarge: "COURSE_012",
  CourseInvalidFileType: "COURSE_013",
  CourseCodeAlreadyExists: "COURSE_014",
  DepartmentNotFound: "COURSE_015",

  /** Skill Passport errors */
  PassportNotFound: "PASSPORT_001",
  PassportHandleAlreadyExists: "PASSPORT_002",
  PassportSkillAlreadyExists: "PASSPORT_003",
  PassportPrivateProfile: "PASSPORT_004",
  PassportSkillNotFound: "PASSPORT_005",
  PassportVerifiedSkillProtected: "PASSPORT_006",
} as const;

/** True for the DOMException a fetch raises when its AbortSignal fires. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/** Narrowing helper for `catch` blocks and TanStack Query's `error`, which are typed `unknown`. */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** The message to show a user for any thrown value, ApiError or not. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
