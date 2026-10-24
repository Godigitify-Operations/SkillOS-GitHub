"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";

/**
 * The signed-in user's own record — `GET /api/users/profile`, which resolves the user from the
 * token and takes no id.
 *
 * The shell (topbar avatar, sidebar profile card) reads the name from `useSession()`, which already
 * has it from the permissions call; this adds the fields only the profile carries, such as the email.
 */
export function useMyProfile() {
  return useQuery({
    queryKey: queryKeys.me.profile(),
    queryFn: ({ signal }) => api.auth.myProfile(signal),
    select: (response) => response.data,
    staleTime: 5 * 60_000,
  });
}
