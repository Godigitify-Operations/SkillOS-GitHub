"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { ActivityLogsParams } from "@/services/activity-logs-api";

/** A page of the activity log, newest first — `GET activity-logs`. */
export function useActivityLogs(params: ActivityLogsParams = {}) {
  return useQuery({
    queryKey: queryKeys.activityLogs.list(params),
    queryFn: ({ signal }) => api.activityLogs.list(params, signal),
    select: (res) => res.data,
    staleTime: 30_000,
  });
}
