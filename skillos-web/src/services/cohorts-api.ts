import type { Http } from "@/api/core/http";
import {
  CohortDeliveryMode,
  CohortMemberStatus,
  CohortStatus,
  CohortType,
  CohortVisibility,
} from "@/services/types/enums";
import type { QueryParams } from "@/services/utils/list-query-params";
import { API_PATH } from "./apipath";

export {
  CohortDeliveryMode,
  CohortMemberStatus,
  CohortStatus,
  CohortType,
  CohortVisibility,
};

export interface CohortCourseItemDto {
  id: string;
  title: string;
  slug?: string | null;
  courseCode?: string | null;
  semester?: number | null;
}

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
  programmeCode?: string | null;
  department?: string | null;
  section?: string | null;
  currentSemester?: number | null;
  semesters?: number[];
  startYear?: number | null;
  endYear?: number | null;
  courseId?: string | null;
  courseName?: string | null;
  courses?: CohortCourseItemDto[];
  price?: number | null;
  currency?: string | null;
  leadInstructorId?: string | null;
  leadInstructorName?: string | null;
  mentorCount?: number;
  maxSeats?: number | null;
  minSeats?: number | null;
  enrolledCount: number;
  pendingInviteCount?: number;
  hasAttachedData?: boolean;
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
  openCount?: number;
  inProgressCount?: number;
  draftCount?: number;
  completedCount?: number;
  cancelledCount?: number;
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
  rollNumber?: string | null;
  avatarUrl?: string | null;
  status: CohortMemberStatus;
  joinedAt: string;
  leftAt?: string | null;
  leftReason?: string | null;
  transferredToCohortId?: string | null;
  transferredToCohortName?: string | null;
  paymentId?: string | null;
  isPendingInvite?: boolean;
  inviteStatus?: string | null;
}

export interface CohortMentorItemDto {
  id: string;
  instructorId: string;
  userId?: string | null;
  fullName: string;
  email?: string | null;
  title?: string | null;
  avatarUrl?: string | null;
  isLead: boolean;
  assignedAt: string;
}

export enum MentorInviteDispatchStatus {
  Sent = 1,
  AddedToBatch = 2,
  AlreadyMentor = 3,
  Skipped = 4,
}

export interface MentorInvitationDto {
  id: string;
  email: string;
  fullName?: string | null;
  status: string;
  semester?: number | null;
  dispatchStatus?: MentorInviteDispatchStatus | null;
  code?: string | null;
  message?: string | null;
  activationUrl: string;
  expiresAt: string;
  createdAt: string;
}

export interface CohortMentorsResponseDto {
  mentors: CohortMentorItemDto[];
  invitations: MentorInvitationDto[];
}

export interface InstituteMentorRowDto {
  id: string;
  instructorId?: string | null;
  cohortId: string;
  cohortName: string;
  fullName: string;
  email: string;
  title: string;
  isLead: boolean;
  status: string;
  date: string;
}

export interface GetInstituteMentorsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  mentor?: string;
  cohortId?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface GetInstituteMentorsResponseDto {
  items: InstituteMentorRowDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CohortLookupsDto {
  universities: {
    id: string;
    name: string;
    programmes: { id: number; name: string; code?: string | null; durationYears?: number; maxSemesters?: number }[];
  }[];
  courses: { id: string; title: string; slug?: string | null }[];
  instructors: { id: string; name: string; title: string }[];
}

export interface GetCohortsParams {
  search?: string;
  name?: string;
  cohortType?: CohortType;
  programmeId?: number;
  semester?: number;
  status?: CohortStatus;
  minStudents?: number;
  maxStudents?: number;
  minMentors?: number;
  maxMentors?: number;
  mentor?: string;
  course?: string;
  createdFrom?: string;
  /** Exclusive upper bound as an ISO instant; see lib/date-range. */
  createdTo?: string;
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
  semesters?: number[];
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

    updateStatus: (id: string, status: CohortStatus) =>
      http.patch(API_PATH.COHORTS.STATUS, id, { id, status }),

    remove: (id: string) =>
      http.del(API_PATH.COHORTS.BY_ID, id),

    getMembers: (cohortId: string, params?: { status?: CohortMemberStatus; search?: string }, signal?: AbortSignal) =>
      http.get<CohortMemberDto[]>(
        API_PATH.COHORTS.MEMBERS.replace("{cohortId}", encodeURIComponent(cohortId)),
        params as QueryParams | undefined,
        signal,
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

    exportMembers: (cohortId: string, signal?: AbortSignal) =>
      http.getBlob(
        API_PATH.COHORTS.EXPORT_MEMBERS.replace("{cohortId}", encodeURIComponent(cohortId)),
        undefined,
        signal,
      ),

    getMentors: (cohortId: string, signal?: AbortSignal) =>
      http.get<CohortMentorsResponseDto>(
        API_PATH.COHORTS.MENTORS.replace("{cohortId}", encodeURIComponent(cohortId)),
        undefined,
        signal,
      ),

    getInstituteMentors: (params?: GetInstituteMentorsParams, signal?: AbortSignal) =>
      http.get<GetInstituteMentorsResponseDto>(
        API_PATH.COHORTS.INSTITUTE_MENTORS,
        params as QueryParams | undefined,
        signal,
      ),

    inviteMentors: (cohortId: string, emails: string[], semester?: number | null) =>
      http.post<MentorInvitationDto[]>(
        API_PATH.COHORTS.INVITE_MENTORS.replace("{cohortId}", encodeURIComponent(cohortId)),
        { cohortId, emails, semester: semester ?? null },
      ),

    removeMentor: (cohortId: string, mentorId: string) =>
      http.del(
        API_PATH.COHORTS.REMOVE_MENTOR.replace("{cohortId}", encodeURIComponent(cohortId)) as `${string}/{id}`,
        mentorId,
      ),
  };
}
