import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type { QueryParams } from "./utils/list-query-params";

export interface AdminMentorCourseDto {
  id: string;
  title: string;
  slug: string;
  courseCode?: string | null;
}

export interface AdminMentorRowDto {
  id: string;
  rowKind: "mentor" | "invite";
  instructorId?: string | null;
  userId?: string | null;
  fullName: string;
  email: string;
  title: string;
  status: string;
  assignedCourses: AdminMentorCourseDto[];
  createdAt: string;
  acceptedAt?: string | null;
  expiresAt?: string | null;
}

export interface AdminMentorsSummaryDto {
  totalMentors: number;
  activeMentors: number;
  pendingInvites: number;
  assignedCourses: number;
}

export interface AdminMentorsResponseDto {
  summary: AdminMentorsSummaryDto;
  items: AdminMentorRowDto[];
  totalCount: number;
  availableCourses: AdminMentorCourseDto[];
}

export interface GetAdminMentorsParams {
  search?: string;
  status?: string;
  mentor?: string;
  title?: string;
  course?: string;
  page?: number;
  pageSize?: number;
}

export interface InviteSkillOsMentorPayload {
  fullName: string;
  email: string;
  title?: string;
  bio?: string;
  courseId?: string | null;
}

export interface InviteSkillOsMentorResultDto {
  id: string;
  email: string;
  fullName?: string | null;
  status: string;
  activationUrl: string;
  expiresAt?: string | null;
}

export function createAdminMentorsApi(http: Http) {
  return {
    list: (params: GetAdminMentorsParams = {}, signal?: AbortSignal) =>
      http.get<AdminMentorsResponseDto>(
        API_PATH.ADMIN_MENTORS.LIST,
        params as QueryParams,
        signal,
      ),
    invite: (payload: InviteSkillOsMentorPayload) =>
      http.post<InviteSkillOsMentorResultDto>(API_PATH.ADMIN_MENTORS.INVITE, payload),
    resendInvite: (id: string) =>
      http.post<InviteSkillOsMentorResultDto>(
        API_PATH.ADMIN_MENTORS.RESEND.replace("{id}", encodeURIComponent(id)),
      ),
    revokeOrRemove: (id: string) =>
      http.del(API_PATH.ADMIN_MENTORS.BY_ID, id),
  };
}
