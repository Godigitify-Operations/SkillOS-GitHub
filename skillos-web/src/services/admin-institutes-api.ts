import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

/** `UniversityStatus` member name. */
export type AdminInstituteStatus = "Draft" | "PendingReview" | "Approved" | "Rejected" | "Published";

export interface AdminInstituteRowDto {
  id: string;
  name: string;
  city: string;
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

/** The super admin's Institutes menu — the API's `Admin Institutes` group. */
export function createAdminInstitutesApi(http: Http) {
  return {
    /** `timeZone`: IANA zone "this month" is counted in; the API defaults to Asia/Kolkata. */
    getSummary: (timeZone?: string, signal?: AbortSignal) =>
      http.get<AdminInstitutesSummaryDto>(API_PATH.ADMIN_INSTITUTES.SUMMARY, { timeZone }, signal),
  };
}
