import { QueryClient } from "@tanstack/react-query";
import { StatusCodes } from "http-status-codes";
import { ApiError } from "@/services/errors";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Admin data changes when someone changes it, not on a timer. 30s keeps tab-switching
        // snappy without serving stale rows after a mutation (mutations invalidate explicitly).
        staleTime: 30_000,
        retry: (failureCount, error) => {
          // Retrying a 401/403/404/409 just repeats a definitive answer more slowly. Only retry
          // things that might genuinely be transient.
          if (
            error instanceof ApiError &&
            error.status < StatusCodes.INTERNAL_SERVER_ERROR &&
            error.status !== StatusCodes.REQUEST_TIMEOUT
          ) {
            return false;
          }
          return failureCount < 2;
        },
        refetchOnWindowFocus: false,
      },
      mutations: {
        // A failed write must never be replayed automatically — POST /api/users isn't idempotent,
        // and a retry could create a second user.
        retry: false,
      },
    },
  });
}
