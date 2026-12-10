import type { Http } from "@/api/core/http";
import { API_PATH } from "./apipath";

export interface InstituteEnrollmentPoint {
  month: string;
  value: number;
}

export interface InstituteActivityItemDto {
  id: string;
  title: string;
  occurredAtIso: string;
  icon: "batch" | "student" | "assignment" | "problem" | "lab";
}

export interface InstituteContentTotalsDto {
  coursesCount: number;
  labsCount: number;
  assignmentsCount: number;
  problemsCount: number;
  contestsCount: number;
}

export interface InstituteDashboardDto {
  enrollmentTrend: InstituteEnrollmentPoint[];
  recentActivity: InstituteActivityItemDto[];
  contentTotals: InstituteContentTotalsDto;
}

export function createInstituteDashboardApi(http: Http) {
  return {
    overview: (signal?: AbortSignal) =>
      http.get<InstituteDashboardDto>(
        API_PATH.INSTITUTE_DASHBOARD.OVERVIEW,
        undefined,
        signal,
      ),
  };
}
