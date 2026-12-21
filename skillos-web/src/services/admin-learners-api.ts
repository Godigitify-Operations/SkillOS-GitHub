import type { Http } from "@/api/core/http";
import type { PathWithId } from "@/api/core/transport";
import type { QueryParams } from "@/services/utils/list-query-params";
import type {
  GetInstituteBatchesResponseDto,
  GetInstituteStudentsParams,
  InstituteStudentTableRowDto,
  InviteStudentsRequestDto,
  StudentInvitationDto,
} from "./institute-students-api";
import { API_PATH } from "./apipath";

export interface AdminUniversityOptionDto {
  id: string;
  name: string;
  logoUrl?: string | null;
}

export interface AdminLearnerTableRowDto extends InstituteStudentTableRowDto {
  universityId?: string | null;
  universityName?: string | null;
  profileImageUrl?: string | null;
}

export interface GetAdminLearnersParams extends GetInstituteStudentsParams {
  universityId?: string;
  student?: string;
  rollNumber?: string;
  dateFrom?: string;
  /** Exclusive upper bound as an ISO instant; see lib/date-range. */
  dateTo?: string;
}

export interface GetAdminLearnerBatchesResponseDto
  extends Omit<GetInstituteBatchesResponseDto, "universityId" | "universityName"> {
  universityId?: string | null;
  universityName?: string | null;
  universities: AdminUniversityOptionDto[];
}

export interface InviteAdminLearnersRequestDto extends InviteStudentsRequestDto {
  universityId: string;
}

/** New student accounts in one calendar month of the `timeZone` sent (not UTC) — not cumulative. */
export interface AdminLearnerRegistrationPointDto {
  year: number;
  month: number;
  label: string;
  count: number;
}

export interface AdminLearnerStatsDto {
  total: number;
  addedThisMonth: number;
  /** The last 12 months, oldest first. */
  registrations: AdminLearnerRegistrationPointDto[];
}

export function createAdminLearnersApi(http: Http) {
  return {
    /** `timeZone`: IANA zone the months are counted in; the API defaults to Asia/Kolkata. */
    getStats: (timeZone?: string, signal?: AbortSignal) =>
      http.get<AdminLearnerStatsDto>(API_PATH.ADMIN_LEARNERS.STATS, { timeZone }, signal),

    getLearners: (params?: GetAdminLearnersParams, signal?: AbortSignal) =>
      http.get<{
        items: AdminLearnerTableRowDto[];
        totalCount: number;
        page: number;
        pageSize: number;
        totalEnrolled: number;
        totalPending: number;
      }>(
        API_PATH.ADMIN_LEARNERS.LIST,
        params as QueryParams | undefined,
        signal,
      ),

    getBatches: (universityId?: string, signal?: AbortSignal) =>
      http.get<GetAdminLearnerBatchesResponseDto>(
        API_PATH.ADMIN_LEARNERS.BATCHES,
        universityId ? { universityId } : undefined,
        signal,
      ),

    inviteLearners: (payload: InviteAdminLearnersRequestDto) =>
      http.post<StudentInvitationDto[]>(API_PATH.ADMIN_LEARNERS.INVITE, payload),

    /** SuperAdmin pre-check, scoped by the university chosen in the wizard (not the caller's). */
    checkLearners: (universityId: string, emails: string[]) =>
      http.post<{ email: string; found: boolean; learnerId?: string | null; fullName?: string | null }[]>(
        API_PATH.ADMIN_LEARNERS.CHECK_LEARNERS,
        { universityId, emails },
      ),

    resendInvite: (id: string) =>
      http.post<unknown>(
        API_PATH.ADMIN_LEARNERS.RESEND_INVITE.replace("{id}", encodeURIComponent(id)),
        {},
      ),

    revokeInvite: (id: string) =>
      http.post<unknown>(
        API_PATH.ADMIN_LEARNERS.REVOKE_INVITE.replace("{id}", encodeURIComponent(id)),
        {},
      ),

    remove: (id: string) =>
      http.del(API_PATH.ADMIN_LEARNERS.BY_ID as PathWithId, id),

    updateRollNumber: (id: string, rollNumber: string | null) =>
      http.patch<unknown>(
        API_PATH.ADMIN_LEARNERS.ROLL_NUMBER as PathWithId,
        id,
        { rollNumber },
      ),
  };
}

export type AdminLearnersApi = ReturnType<typeof createAdminLearnersApi>;
