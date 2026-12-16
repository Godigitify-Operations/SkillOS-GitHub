import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";
import type { PagedResult } from "@/services/types/api-types";

/** `UniversityStatus` member name. */
export type AdminInstituteStatus = "Draft" | "PendingReview" | "Approved" | "Rejected" | "Published";

export interface AdminInstituteRowDto {
  id: string;
  name: string;
  city: string;
  logoUrl: string | null;
  status: AdminInstituteStatus;
  studentsCount: number;
  programmesCount: number;
  createdAt: string;
}

export interface AdminInstitutesSummaryDto {
  total: number;
  addedThisMonth: number;
  /** The five most recently onboarded institutes, newest first. */
  recent: AdminInstituteRowDto[];
}

/** `active`: an admin has signed in · `pending`: only invitations out · `none`: nobody yet. */
export type AdminStatusFilter = "active" | "pending" | "none";

export interface GetAdminInstitutesParams {
  search?: string;
  name?: string;
  code?: string;
  state?: string;
  adminStatus?: AdminStatusFilter;
  minStudents?: number;
  maxStudents?: number;
  page?: number;
  pageSize?: number;
}

export interface AdminInstituteListItemDto {
  id: string;
  name: string;
  shortName: string | null;
  code: string | null;
  city: string;
  state: string | null;
  country: string;
  logoUrl: string | null;
  activeAdmins: number;
  pendingInvites: number;
  studentsCount: number;
  createdAt: string;
}

export interface AdminInstitutesStatsDto {
  totalInstitutes: number;
  activeAdmins: number;
  pendingInvites: number;
  invitesExpiringThisWeek: number;
}

export type InstituteAdminStatus = "Active" | "Inactive" | "Pending" | "Expired";

export interface InstituteAdminDto {
  key: string;
  userId: string | null;
  invitationId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  status: InstituteAdminStatus;
  invitedAt: string | null;
  expiresAt: string | null;
  acceptedAt: string | null;
}

export interface AdminInstituteDetailDto {
  id: string;
  name: string;
  shortName: string | null;
  code: string | null;
  country: string;
  state: string | null;
  city: string;
  aliases: string | null;
  logoUrl: string | null;
  studentsCount: number;
  programmesCount: number;
  createdAt: string;
  admins: InstituteAdminDto[];
}

export interface InstituteAdminInviteResultDto {
  invitationId: string;
  fullName: string;
  email: string;
  status: "Pending" | "Active";
  expiresAt: string | null;
  /** Null when the address already had an account and was added to the institute directly. */
  activationUrl: string | null;
  addedToExistingAccount: boolean;
  /** False when the email could not be delivered; the invitation still stands and can be resent. */
  emailSent: boolean;
}

export interface CreateAdminInstituteResultDto {
  id: string;
  name: string;
  logoUrl: string | null;
  invitations: InstituteAdminInviteResultDto[];
}

/** The days an invitation link stays valid; the API accepts only these. */
export const INVITE_EXPIRY_DAYS = [7, 14, 30] as const;
export type InviteExpiryDays = (typeof INVITE_EXPIRY_DAYS)[number];

export interface InstituteDetailsPayload {
  name: string;
  shortName?: string | null;
  code: string;
  country: string;
  state: string;
  city: string;
  aliases?: string | null;
  logoUrl?: string | null;
}

export interface InstituteAdminInvitePayload {
  fullName: string;
  email: string;
  phone?: string | null;
}

export interface CreateAdminInstitutePayload extends InstituteDetailsPayload {
  admins: InstituteAdminInvitePayload[];
  personalNote?: string | null;
  expiresInDays: InviteExpiryDays;
}

export interface InviteInstituteAdminPayload extends InstituteAdminInvitePayload {
  personalNote?: string | null;
  expiresInDays: InviteExpiryDays;
}

function invitationPath(path: string, id: string, invitationId: string): string {
  return path.replace("{id}", encodeURIComponent(id)).replace("{invitationId}", encodeURIComponent(invitationId));
}

/** The super admin's Institutes menu — the API's `Admin Institutes` group. */
export function createAdminInstitutesApi(http: Http) {
  return {
    /** `timeZone`: IANA zone "this month" is counted in; the API defaults to Asia/Kolkata. */
    getSummary: (timeZone?: string, signal?: AbortSignal) =>
      http.get<AdminInstitutesSummaryDto>(API_PATH.ADMIN_INSTITUTES.SUMMARY, { timeZone }, signal),
    list: (params: GetAdminInstitutesParams, signal?: AbortSignal) =>
      http.get<PagedResult<AdminInstituteListItemDto>>(API_PATH.ADMIN_INSTITUTES.LIST, { ...params }, signal),
    getStats: (signal?: AbortSignal) =>
      http.get<AdminInstitutesStatsDto>(API_PATH.ADMIN_INSTITUTES.STATS, undefined, signal),
    getById: (id: string, signal?: AbortSignal) =>
      http.getById<AdminInstituteDetailDto>(API_PATH.ADMIN_INSTITUTES.BY_ID, id, undefined, signal),
    create: (payload: CreateAdminInstitutePayload) =>
      http.post<CreateAdminInstituteResultDto, CreateAdminInstitutePayload>(API_PATH.ADMIN_INSTITUTES.LIST, payload),
    update: (id: string, payload: InstituteDetailsPayload) =>
      http.put<AdminInstituteDetailDto, InstituteDetailsPayload>(
        API_PATH.ADMIN_INSTITUTES.BY_ID.replace("{id}", encodeURIComponent(id)), payload),
    invite: (id: string, payload: InviteInstituteAdminPayload) =>
      http.post<InstituteAdminInviteResultDto, InviteInstituteAdminPayload>(
        API_PATH.ADMIN_INSTITUTES.INVITATIONS.replace("{id}", encodeURIComponent(id)), payload),
    resendInvitation: (id: string, invitationId: string) =>
      http.post<InstituteAdminInviteResultDto>(
        invitationPath(API_PATH.ADMIN_INSTITUTES.RESEND_INVITATION, id, invitationId), {}),
    revokeInvitation: (id: string, invitationId: string) =>
      http.post(invitationPath(API_PATH.ADMIN_INSTITUTES.REVOKE_INVITATION, id, invitationId), {}),
    uploadLogo: (file: File) => {
      const body = new FormData();
      body.append("file", file);
      return http.postForm<{ url: string }>(API_PATH.ADMIN_INSTITUTES.LOGO, body);
    },
  };
}
