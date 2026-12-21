import type { Http } from "@/api/core/http";
import type { PagedResult } from "@/services/types/api-types";
import { API_PATH } from "./apipath";

export interface NotificationResponseDto {
  id: string;
  groupId: string;
  channel: string | number;
  priority: string | number;
  templateKey?: string | null;
  title?: string | null;
  message?: string | null;
  isRead: boolean;
  readAt?: string | null;
  data?: Record<string, string> | null;
  createdAt: string;
}

export interface GetMyNotificationsParams {
  page?: number;
  pageSize?: number;
  unreadOnly?: boolean;
}

export function createNotificationsApi(http: Http) {
  return {
    list: (params: GetMyNotificationsParams = {}, signal?: AbortSignal) =>
      http.get<PagedResult<NotificationResponseDto>>(
        API_PATH.NOTIFICATIONS.ME,
        {
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 50,
          ...(params.unreadOnly !== undefined ? { unreadOnly: params.unreadOnly } : {}),
        },
        signal,
      ),
    markRead: (id: string) =>
      http.patch(API_PATH.NOTIFICATIONS.MARK_READ, id),
    markAllRead: () => http.patchPath(API_PATH.NOTIFICATIONS.MARK_ALL_READ),
  };
}
