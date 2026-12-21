import { StatusCodes } from "http-status-codes";
import { ApiError, isAbortError, parseApiError } from "@/services/errors";
import type {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiResponse,
} from "@/services/types/api-types";
import { buildQueryString } from "@/services/utils/list-query-params";
import type { HttpMethod, PathWithId, RequestOptions, Transport } from "./transport";

/**
 * The single request pipeline. Every HTTP call this app makes runs through here; only the
 * `Transport` differs (see `core/transport.ts`).
 *
 * Returns the FULL envelope (`ApiResponse<T>`), never the bare payload. Read `.data` at the call
 * site; client hooks unwrap with `select: (r) => r.data`.
 *
 * FormData bodies pass through unchanged so the browser can set the multipart boundary.
 */

/**
 * Not encoded. Ids here are GUIDs the API gave us, so there is nothing in one to escape, and
 * encoding an already-safe segment is how `%2520` gets into a URL.
 */
function withId(path: PathWithId, id: string): string {
  return path.replace("{id}", id);
}

async function readBody(response: Response): Promise<unknown> {
  // 204 is the normal answer to PUT/PATCH/DELETE here, and an explicit `content-length: 0` means
  // the same on a status that allows a body.
  if (response.status === StatusCodes.NO_CONTENT) return null;
  if (response.headers.get("content-length") === "0") return null;

  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    // Non-JSON means something upstream answered — a crash page, a gateway.
    return text;
  }
}

function isEnvelope(payload: unknown): payload is ApiResponse<unknown> {
  return typeof payload === "object" && payload !== null && "statusCode" in payload && "data" in payload;
}

/**
 * The .NET API always envelopes; this app's own `/api/auth/*` routes never do. The fallback is what
 * lets both share this pipeline, so callers never branch on null.
 */
function toEnvelope<TData>(status: number, payload: unknown): ApiResponse<TData> {
  if (isEnvelope(payload)) return payload as ApiResponse<TData>;
  return {
    statusCode: status,
    message: "",
    data: (payload ?? undefined) as TData,
    timestamp: new Date().toISOString(),
  };
}

export function createHttp(transport: Transport) {
  async function sendWithRetry(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
  ): Promise<Response> {
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    const body = isFormData
      ? (options.body as FormData)
      : options.body === undefined
        ? undefined
        : JSON.stringify(options.body);
    const url = `${transport.baseUrl}/${path}${buildQueryString(options.params)}`;

    async function send(): Promise<Response> {
      // Resolved OUTSIDE the try on purpose. `direct.ts` mints an access token in here, and a
      // failure to do that is an authentication error with its own meaning — laundering it into
      // `networkError` would report "check your connection" for an expired session.
      const headers = await transport.headers(body !== undefined, isFormData);
      try {
        return await fetch(url, {
          method,
          body,
          signal: options.signal,
          headers,
          credentials: transport.credentials,
          cache: transport.cache,
        });
      } catch (error) {
        // An abort is a cancellation, not a failure — let TanStack Query see it as one rather than
        // an error state on a component that has already gone.
        if (isAbortError(error)) throw error;
        throw new ApiError(transport.networkError);
      }
    }

    let response = await send();

    // One retry, and only for a transport that says it can do something about a 401 — today that is
    // the direct transport rotating its token. The body of the rejected response is never read;
    // there is nothing in a 401 worth keeping once we intend to replace it.
    if (response.status === StatusCodes.UNAUTHORIZED && transport.recoverFromUnauthorized) {
      if (await transport.recoverFromUnauthorized()) response = await send();
    }

    if (!response.ok) {
      if (response.status === StatusCodes.UNAUTHORIZED) transport.onUnauthorized?.();
      const payload = await readBody(response);
      throw parseApiError(response.status, payload);
    }

    return response;
  }

  async function request<TData>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
  ): Promise<ApiResponse<TData>> {
    const response = await sendWithRetry(method, path, options);
    const payload = await readBody(response);
    return toEnvelope<TData>(response.status, payload);
  }

  return {
    get: <TData>(path: string, params?: RequestOptions["params"], signal?: AbortSignal): Promise<ApiOkResponse<TData>> =>
      request<TData>("GET", path, { params, signal }),

    getBlob: async (path: string, params?: RequestOptions["params"], signal?: AbortSignal): Promise<Blob> => {
      const response = await sendWithRetry("GET", path, { params, signal });
      return response.blob();
    },

    getById: <TData>(path: PathWithId, id: string, params?: RequestOptions["params"], signal?: AbortSignal): Promise<ApiOkResponse<TData>> =>
      request<TData>("GET", withId(path, id), { params, signal }),

    /** Creates return 201 with the new id in `data`; action endpoints return 204. */
    post: <TData = void, TBody = unknown>(path: string, body?: TBody): Promise<ApiCreatedResponse<TData>> =>
      request<TData>("POST", path, { body }),

    postById: <TData = void, TBody = unknown>(path: PathWithId, id: string, body?: TBody): Promise<ApiResponse<TData>> =>
      request<TData>("POST", withId(path, id), { body }),

    /** Passes FormData untouched and lets the browser set Content-Type with multipart boundary. */
    postForm: <TData = void>(path: string, body: FormData): Promise<ApiOkResponse<TData>> =>
      request<TData>("POST", path, { body }),

    put: <TData = void, TBody = unknown>(path: string, body?: TBody): Promise<ApiOkResponse<TData>> =>
      request<TData>("PUT", path, { body }),

    /** Every PUT-by-id in this API answers 204 — there is no payload to read. */
    putById: <TBody = unknown>(path: PathWithId, id: string, body?: TBody): Promise<ApiNoContentResponse> =>
      request<undefined>("PUT", withId(path, id), { body }),

    patch: <TBody = unknown>(path: PathWithId, id: string, body?: TBody): Promise<ApiNoContentResponse> =>
      request<undefined>("PATCH", withId(path, id), { body }),

    patchPath: <TBody = unknown>(path: string, body?: TBody): Promise<ApiNoContentResponse> =>
      request<undefined>("PATCH", path, { body }),

    /** Soft-delete server-side; answers 204. */
    del: (path: PathWithId, id: string, params?: RequestOptions["params"]): Promise<ApiNoContentResponse> =>
      request<undefined>("DELETE", withId(path, id), { params }),

    delPath: <TData = void>(path: string): Promise<ApiOkResponse<TData>> =>
      request<TData>("DELETE", path),
  };
}

/** What every feature service is written against, knowing nothing about which transport built it. */
export type Http = ReturnType<typeof createHttp>;
