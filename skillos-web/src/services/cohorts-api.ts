import type { Http } from "@/api/core/http";
import type { QueryParams } from "@/services/utils/list-query-params";
import { API_PATH } from "./apipath";

export const CohortType = {
  University: 1,
  Public: 2,
} as const;
export type CohortType = (typeof CohortType)[keyof typeof CohortType];

export const CohortDeliveryMode = {
  Online: 1,
  Offline: 2,
  Hybrid: 3,
} as const;
export type CohortDeliveryMode = (typeof CohortDeliveryMode)[keyof typeof CohortDeliveryMode];

export const CohortVisibility = {
  Private: 1,
  Unlisted: 2,
  Public: 3,
} as const;
export type CohortVisibility = (typeof CohortVisibility)[keyof typeof CohortVisibility];

export const CohortStatus = {
  Draft: 1,
  Open: 2,
  InProgress: 3,
  Completed: 4,
  Cancelled: 5,
} as const;
export type CohortStatus = (typeof CohortStatus)[keyof typeof CohortStatus];

export const CohortMemberStatus = {
  Active: 1,
  Completed: 2,
  Withdrawn: 3,
  Transferred: 4,
} as const;
export type CohortMemberStatus = (typeof CohortMemberStatus)[keyof typeof CohortMemberStatus];

export const CohortEnrollmentSource = {
  Payment: 1,
  AdminAdded: 2,
  BulkImport: 3,
  Invite: 4,
} as const;
export type CohortEnrollmentSource = (typeof CohortEnrollmentSource)[keyof typeof CohortEnrollmentSource];

export interface CohortListItemDto {
  id: string;
  cohortType: CohortType;
  name: string;
  code: string;
  slug?: string | null;
  status: CohortStatus;
  deliveryMode: CohortDeliveryMode;
  visibility: CohortVisibility;
  startDate: string;
  endDate: string;
  timezone: string;
  universityId?: string | null;
  universityName?: string | null;
  programmeId?: number | null;
  programmeName?: string | null;
  department?: string | null;
  section?: string | null;
  currentSemester?: number | null;
  startYear?: number | null;
  endYear?: number | null;
  courseId?: string | null;
  courseName?: string | null;
  price?: number | null;
  currency?: string | null;
  leadInstructorId?: string | null;
  leadInstructorName?: string | null;
  maxSeats?: number | null;
  minSeats?: number | null;
  enrolledCount: number;
  seatsLeft?: number | null;
  enrollmentState: string;
  progressLabel?: string | null;
  createdAt: string;
}

export interface CohortDetailDto extends CohortListItemDto {
  description?: string | null;
  enrollmentOpensAt?: string | null;
  enrollmentClosesAt?: string | null;
  refundPolicy?: string | null;
  liveSessionLink?: string | null;
  communityLink?: string | null;
  issueCertificate: boolean;
}

export interface CohortSummaryDto {
  totalBatches: number;
  totalStudents: number;
  assignedFaculty: number;
  activeSemesters: number;
}

export interface CohortListResponseDto {
  summary: CohortSummaryDto;
  items: CohortListItemDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CohortMemberDto {
  id: string;
  cohortId: string;
  learnerId: string;
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  status: CohortMemberStatus;
  joinedAt: string;
  leftAt?: string | null;
  leftReason?: string | null;
  transferredToCohortId?: string | null;
  transferredToCohortName?: string | null;
  enrollmentSource: CohortEnrollmentSource;
  paymentId?: string | null;
}

export interface CohortLookupsDto {
  universities: {
    id: string;
    name: string;
    programmes: { id: number; name: string; code?: string | null }[];
  }[];
  courses: { id: string; title: string; slug?: string | null }[];
  instructors: { id: string; name: string; title: string }[];
}

export interface GetCohortsParams {
  search?: string;
  cohortType?: CohortType;
  programmeId?: number;
  semester?: number;
  status?: CohortStatus;
  page?: number;
  pageSize?: number;
}

export interface CreateCohortPayload {
  cohortType: CohortType;
  name: string;
  code: string;
  description?: string;
  startDate: string;
  endDate: string;
  timezone: string;
  deliveryMode: CohortDeliveryMode;
  visibility: CohortVisibility;
  maxSeats?: number | null;
  minSeats?: number | null;
  leadInstructorId?: string | null;
  status: CohortStatus;
  universityId?: string | null;
  programmeId?: number | null;
  startYear?: number | null;
  endYear?: number | null;
  department?: string | null;
  section?: string | null;
  currentSemester?: number | null;
  courseId?: string | null;
  slug?: string | null;
  price?: number | null;
  currency?: string | null;
  enrollmentOpensAt?: string | null;
  enrollmentClosesAt?: string | null;
  refundPolicy?: string | null;
  liveSessionLink?: string | null;
  communityLink?: string | null;
  issueCertificate?: boolean;
}

export type UpdateCohortPayload = Omit<CreateCohortPayload, "cohortType"> & { id: string };

export function createCohortsApi(http: Http) {
  return {
    list: (params?: GetCohortsParams, signal?: AbortSignal) =>
      http.get<CohortListResponseDto>(API_PATH.COHORTS.LIST, params as QueryParams | undefined, signal),

    lookups: (signal?: AbortSignal) =>
      http.get<CohortLookupsDto>(API_PATH.COHORTS.LOOKUPS, undefined, signal),

    checkLearners: (emails: string[]) =>
      http.post<{ email: string; found: boolean; learnerId?: string | null; fullName?: string | null }[]>(
        API_PATH.COHORTS.CHECK_LEARNERS,
        { emails },
      ),

    getById: (id: string, signal?: AbortSignal) =>
      http.get<CohortDetailDto>(API_PATH.COHORTS.BY_ID.replace("{id}", encodeURIComponent(id)), undefined, signal),

    getPublicBySlug: (slug: string, signal?: AbortSignal) =>
      http.get<CohortDetailDto>(API_PATH.COHORTS.PUBLIC_BY_SLUG.replace("{slug}", encodeURIComponent(slug)), undefined, signal),

    create: (payload: CreateCohortPayload) =>
      http.post<CohortDetailDto>(API_PATH.COHORTS.LIST, payload),

    update: (payload: UpdateCohortPayload) =>
      http.put<CohortDetailDto>(API_PATH.COHORTS.BY_ID.replace("{id}", encodeURIComponent(payload.id)), payload),

    getMembers: (cohortId: string, params?: { status?: CohortMemberStatus; search?: string }, signal?: AbortSignal) =>
      http.get<CohortMemberDto[]>(
        API_PATH.COHORTS.MEMBERS.replace("{cohortId}", encodeURIComponent(cohortId)),
        params as QueryParams | undefined,
        signal,
      ),

    addMembers: (cohortId: string, emails: string[], enrollmentSource: CohortEnrollmentSource = CohortEnrollmentSource.AdminAdded) =>
      http.post<CohortMemberDto[]>(
        API_PATH.COHORTS.MEMBERS.replace("{cohortId}", encodeURIComponent(cohortId)),
        { cohortId, emails, enrollmentSource },
      ),

    withdrawMember: (cohortId: string, memberId: string, reason?: string) =>
      http.post<CohortMemberDto>(
        API_PATH.COHORTS.WITHDRAW_MEMBER
          .replace("{cohortId}", encodeURIComponent(cohortId))
          .replace("{memberId}", encodeURIComponent(memberId)),
        { cohortId, memberId, reason },
      ),

    transferMember: (cohortId: string, memberId: string, targetCohortId: string, reason?: string) =>
      http.post<CohortMemberDto>(
        API_PATH.COHORTS.TRANSFER_MEMBER
          .replace("{cohortId}", encodeURIComponent(cohortId))
          .replace("{memberId}", encodeURIComponent(memberId)),
        { cohortId, memberId, targetCohortId, reason },
      ),
  };
}
