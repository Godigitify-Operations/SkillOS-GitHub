"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query/keys";
import { SIGN_IN_PATH } from "@/lib/routes";
import { api } from "@/api/client";
import { appLogout } from "@/services/app-auth-api";
import { clearAccessToken } from "@/lib/auth/access-token";
import { getErrorMessage } from "@/services/errors";
import type { MenuType, PermissionType } from "@/services/types/enums";
import { can as canDo, canSeeMenu as canSeeMenuFn, toPermissionMap } from "./permissions";
import { buildNavigation, type Navigation } from "./navigation";

/**
 * The signed-in user and what they can do.
 *
 * Sourced from GET /api/auth/me/permissions rather than from the JWT: the API deliberately puts
 * no role or permission claims in the token, and resolves authorization from the database on every
 * request. That means permission changes take effect immediately — but also that the token tells us
 * nothing, so we must ask.
 */
export function useSession(options?: { enabled?: boolean }) {
  const query = useQuery({
    queryKey: queryKeys.me.permissions(),
    queryFn: ({ signal }) => api.auth.myPermissions(signal),
    select: (response) => response.data,
    enabled: options?.enabled ?? true,
    // Permissions rarely change mid-session, and this gates the whole UI — don't refetch it on
    // every navigation.
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: false,
  });

  const permissions = useMemo(() => toPermissionMap(query.data), [query.data]);

  const navigation: Navigation = useMemo(() => buildNavigation(query.data), [query.data]);

  const can = useCallback(
    (menu: MenuType, permission: PermissionType) => canDo(permissions, menu, permission),
    [permissions],
  );

  const canSeeMenu = useCallback((menu: MenuType) => canSeeMenuFn(permissions, menu), [permissions]);

  return {
    user: query.data,
    permissions,
    navigation,
    can,
    canSeeMenu,
    isBatchScopedInstructor: Boolean(query.data?.isBatchScopedInstructor),
    isSkillOsMentor: Boolean(query.data?.isSkillOsMentor),
    isLoading: query.isLoading,
    isPending: query.isPending,
    error: query.error,
  };
}

/**
 * Signs out: drops the session cookie, then leaves for /signin.
 *
 * The cookie is httpOnly, so `POST /api/auth/logout` is the only thing that can clear it — there is
 * no client-side fallback to reach for if it fails. Which is why a failure stops here rather than
 * navigating anyway: the session would still be valid, `proxy.ts` would bounce /signin straight back
 * to the dashboard, and the button would look like it had done nothing at all.
 */
export function useLogout() {
  const queryClient = useQueryClient();

  return useCallback(async () => {
    try {
      await appLogout();
    } catch (error) {
      toast.error(getErrorMessage(error, "We couldn't sign you out. Please try again."));
    } finally {
      // Discard cached learner data and in-memory access tokens
      queryClient.clear();
      clearAccessToken();

      if (typeof window !== "undefined") {
        try {
          for (let i = window.localStorage.length - 1; i >= 0; i--) {
            const key = window.localStorage.key(i);
            if (
              key &&
              (key.startsWith("contest-drafts:") ||
                key.startsWith("skillos-compiler-draft:") ||
                key === "skillos.institute-reports.recent")
            ) {
              window.localStorage.removeItem(key);
            }
          }
          for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
            const key = window.sessionStorage.key(i);
            if (
              key &&
              (key.startsWith("contest-drafts:") ||
                key.startsWith("skillos-compiler-draft:") ||
                key === "skillos.institute-reports.recent" ||
                key.startsWith("skillos_contest_wizard_draft_") ||
                key.startsWith("contest-attempt-summary:"))
            ) {
              window.sessionStorage.removeItem(key);
            }
          }
        } catch {
          // Ignore storage errors on sign-out
        }
      }

      // Full document navigation wipes Next.js's Client-side Router Cache so a subsequent login
      // as a different role cannot reuse a cached /dashboard redirect from the previous session.
      window.location.replace(SIGN_IN_PATH);
    }
  }, [queryClient]);
}
