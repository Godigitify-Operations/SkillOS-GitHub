import "server-only";

import { apiRefresh } from "@/api/server";
import type { LoginResponse } from "@/services/types/auth-types";

/**
 * Single-flight refresh.
 *
 * The API ROTATES the refresh token on every use (RefreshTokenCommandHandler): the old token stops
 * working the moment a new one is issued. A dashboard page fires several queries at once, so
 * without this, a page load with an expired access token would fire N concurrent refreshes — the
 * first succeeds and the rest 401 with USER_011, logging the user out at random.
 *
 * Keying by the refresh token (not the user) means concurrent callers holding the SAME token share
 * one in-flight request and all receive the same rotated pair.
 *
 * Caveat: this is per-process. Across multiple Next.js instances two requests could still race.
 * The window is ~1 second at token expiry and the cost is one spurious re-login, so it isn't worth
 * a shared lock; if it ever shows up in practice, move the map to Redis.
 */
const inFlight = new Map<string, Promise<LoginResponse>>();

export function refreshSession(refreshToken: string): Promise<LoginResponse> {
  const existing = inFlight.get(refreshToken);
  if (existing) return existing;

  const promise = apiRefresh(refreshToken).finally(() => {
    inFlight.delete(refreshToken);
  });

  inFlight.set(refreshToken, promise);
  return promise;
}
