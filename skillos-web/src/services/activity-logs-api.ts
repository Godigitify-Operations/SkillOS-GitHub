import type { Http } from "@/api/core/http";
import type { PagedResult } from "./types/api-types";
import { API_PATH } from "./apipath";

export interface ActivityLogItemDto {
  id: string;
  /** The acting user's name, or "System". */
  actorName: string;
  /** `EntityStatusAction` member name: Created, Updated, Deleted, … */
  action: string;
  /** The entity's CLR type name: University, Learner, CourseDetail, … */
  entityType: string;
  entityName: string | null;
  occurredAt: string;
}

export interface ActivityLogsParams {
  page?: number;
  pageSize?: number;
}

/** The audit trail — the API's `Activity Logs` group, newest first. */
export function createActivityLogsApi(http: Http) {
  return {
    list: (params: ActivityLogsParams = {}, signal?: AbortSignal) =>
      http.get<PagedResult<ActivityLogItemDto>>(
        API_PATH.ACTIVITY_LOGS.LIST,
        { page: params.page, pageSize: params.pageSize },
        signal,
      ),
  };
}
